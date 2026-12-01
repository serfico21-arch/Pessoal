-- LOJA R-17 (produtos vendidos na barbearia). Totalmente separada do caixa da barbearia.
-- Só cria coisas novas (lj_*). Não mexe nas tabelas da barbearia. Nada é apagado: "cancelar" só marca.

create table if not exists public.lj_produtos(
  id uuid primary key default gen_random_uuid(),
  loja_id text not null,
  nome text not null,
  qtd integer not null default 0,
  custo numeric(10,2) not null default 0,
  preco numeric(10,2) not null default 0,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create table if not exists public.lj_movs(
  id uuid primary key default gen_random_uuid(),
  loja_id text not null,
  data date not null,
  tipo text not null check (tipo in ('venda','entrada','saida')),
  produto_id uuid,
  produto text,
  qtd integer not null default 0,
  custo_unit numeric(10,2) not null default 0,
  valor numeric(10,2) not null default 0,
  descricao text,
  fiado_id uuid,
  cancelado boolean not null default false,
  criado_em timestamptz not null default now()
);
create table if not exists public.lj_fiado(
  id uuid primary key default gen_random_uuid(),
  loja_id text not null,
  data date not null,
  nome text not null,
  produto_id uuid,
  produto text,
  qtd integer not null default 1,
  custo_unit numeric(10,2) not null default 0,
  valor numeric(10,2) not null default 0,
  pago boolean not null default false,
  pago_em date,
  cancelado boolean not null default false,
  criado_em timestamptz not null default now()
);
create index if not exists lj_produtos_loja on public.lj_produtos(loja_id);
create index if not exists lj_movs_loja_data on public.lj_movs(loja_id,data);
create index if not exists lj_fiado_loja on public.lj_fiado(loja_id,pago);
alter table public.lj_produtos enable row level security;
alter table public.lj_movs enable row level security;
alter table public.lj_fiado enable row level security;
revoke all on public.lj_produtos, public.lj_movs, public.lj_fiado from anon, authenticated;

-- tudo de uma vez: produtos, movimentos do período e fiados
create or replace function public.lj_dados(p_token uuid, p_de date, p_ate date)
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare l text := public._sessao(p_token);
begin
  return jsonb_build_object(
    'produtos', coalesce((select jsonb_agg(to_jsonb(p) order by p.ativo desc, lower(p.nome)) from public.lj_produtos p where p.loja_id=l),'[]'),
    'movs', coalesce((select jsonb_agg(to_jsonb(m) order by m.data desc, m.criado_em desc) from public.lj_movs m where m.loja_id=l and m.data between p_de and p_ate),'[]'),
    'fiados', coalesce((select jsonb_agg(to_jsonb(f) order by f.pago, f.data desc, f.criado_em desc) from public.lj_fiado f where f.loja_id=l and not f.cancelado and (not f.pago or f.pago_em between p_de and p_ate)),'[]')
  );
end $$;

create or replace function public.lj_produto_salvar(p_token uuid, p_id uuid, p_nome text, p_qtd integer, p_custo numeric, p_preco numeric)
returns uuid language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token); v uuid;
begin
  if length(coalesce(trim(p_nome),''))<1 or coalesce(p_custo,0)<0 or coalesce(p_preco,0)<0 then raise exception 'dados'; end if;
  if p_id is null then
    insert into public.lj_produtos(loja_id,nome,qtd,custo,preco) values(l,left(trim(p_nome),80),coalesce(p_qtd,0),coalesce(p_custo,0),coalesce(p_preco,0)) returning id into v;
  else
    update public.lj_produtos set nome=left(trim(p_nome),80), qtd=coalesce(p_qtd,qtd), custo=coalesce(p_custo,0), preco=coalesce(p_preco,0)
     where id=p_id and loja_id=l returning id into v;
  end if;
  return v;
end $$;

-- chegou mercadoria: soma no estoque e (se quiser) lança a saída no caixa da loja
create or replace function public.lj_repor(p_token uuid, p_id uuid, p_qtd integer, p_valor numeric, p_data date)
returns void language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token); pr record;
begin
  if coalesce(p_qtd,0)<1 then raise exception 'dados'; end if;
  update public.lj_produtos set qtd=qtd+p_qtd where id=p_id and loja_id=l returning * into pr;
  if pr.id is null then raise exception 'dados'; end if;
  if coalesce(p_valor,0)>0 then
    insert into public.lj_movs(loja_id,data,tipo,produto_id,produto,qtd,valor,descricao)
    values(l,coalesce(p_data,current_date),'saida',pr.id,pr.nome,p_qtd,p_valor,'Compra de mercadoria: '||pr.nome);
  end if;
end $$;

create or replace function public.lj_produto_ativo(p_token uuid, p_id uuid, p_ativo boolean)
returns void language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token);
begin update public.lj_produtos set ativo=p_ativo where id=p_id and loja_id=l; end $$;

-- venda: tira do estoque. Se tiver nome do devedor, vai para o fiado (não entra no caixa até pagar)
create or replace function public.lj_vender(p_token uuid, p_data date, p_produto uuid, p_qtd integer, p_valor numeric, p_fiado text)
returns uuid language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token); pr record; v uuid;
begin
  if coalesce(p_qtd,0)<1 or coalesce(p_valor,-1)<0 then raise exception 'dados'; end if;
  update public.lj_produtos set qtd=qtd-p_qtd where id=p_produto and loja_id=l returning * into pr;
  if pr.id is null then raise exception 'dados'; end if;
  if length(coalesce(trim(p_fiado),''))>0 then
    insert into public.lj_fiado(loja_id,data,nome,produto_id,produto,qtd,custo_unit,valor)
    values(l,coalesce(p_data,current_date),left(trim(p_fiado),80),pr.id,pr.nome,p_qtd,pr.custo,p_valor) returning id into v;
  else
    insert into public.lj_movs(loja_id,data,tipo,produto_id,produto,qtd,custo_unit,valor)
    values(l,coalesce(p_data,current_date),'venda',pr.id,pr.nome,p_qtd,pr.custo,p_valor) returning id into v;
  end if;
  return v;
end $$;

create or replace function public.lj_mov_add(p_token uuid, p_data date, p_tipo text, p_descricao text, p_valor numeric)
returns uuid language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token); v uuid;
begin
  if p_tipo not in ('entrada','saida') or length(coalesce(trim(p_descricao),''))<1 or coalesce(p_valor,0)<=0 then raise exception 'dados'; end if;
  insert into public.lj_movs(loja_id,data,tipo,valor,descricao) values(l,coalesce(p_data,current_date),p_tipo,p_valor,left(trim(p_descricao),120)) returning id into v;
  return v;
end $$;

-- desfazer um lançamento errado (não apaga, só marca). Venda cancelada devolve ao estoque.
create or replace function public.lj_mov_cancelar(p_token uuid, p_id uuid)
returns void language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token); m record;
begin
  update public.lj_movs set cancelado=true where id=p_id and loja_id=l and not cancelado returning * into m;
  if m.id is null then return; end if;
  if m.tipo='venda' and m.produto_id is not null then
    if m.fiado_id is not null then
      update public.lj_fiado set pago=false, pago_em=null where id=m.fiado_id and loja_id=l;
    else
      update public.lj_produtos set qtd=qtd+m.qtd where id=m.produto_id and loja_id=l;
    end if;
  end if;
  if m.tipo='saida' and m.produto_id is not null and m.descricao like 'Compra de mercadoria:%' then
    update public.lj_produtos set qtd=qtd-m.qtd where id=m.produto_id and loja_id=l;
  end if;
end $$;

-- fiado pago: entra no caixa da loja no dia do pagamento
create or replace function public.lj_fiado_pagar(p_token uuid, p_id uuid, p_data date)
returns void language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token); f record;
begin
  update public.lj_fiado set pago=true, pago_em=coalesce(p_data,current_date) where id=p_id and loja_id=l and not pago and not cancelado returning * into f;
  if f.id is null then return; end if;
  insert into public.lj_movs(loja_id,data,tipo,produto_id,produto,qtd,custo_unit,valor,descricao,fiado_id)
  values(l,f.pago_em,'venda',f.produto_id,f.produto,f.qtd,f.custo_unit,f.valor,'Fiado pago: '||f.nome,f.id);
end $$;

-- fiado anotado errado: marca cancelado e devolve ao estoque
create or replace function public.lj_fiado_cancelar(p_token uuid, p_id uuid)
returns void language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token); f record;
begin
  update public.lj_fiado set cancelado=true where id=p_id and loja_id=l and not pago and not cancelado returning * into f;
  if f.id is not null and f.produto_id is not null then
    update public.lj_produtos set qtd=qtd+f.qtd where id=f.produto_id and loja_id=l;
  end if;
end $$;

grant execute on function public.lj_dados(uuid,date,date), public.lj_produto_salvar(uuid,uuid,text,integer,numeric,numeric),
  public.lj_repor(uuid,uuid,integer,numeric,date), public.lj_produto_ativo(uuid,uuid,boolean),
  public.lj_vender(uuid,date,uuid,integer,numeric,text), public.lj_mov_add(uuid,date,text,text,numeric),
  public.lj_mov_cancelar(uuid,uuid), public.lj_fiado_pagar(uuid,uuid,date), public.lj_fiado_cancelar(uuid,uuid) to anon, authenticated;

-- Versão 36: editar e excluir (excluir só esconde; dados ficam guardados)
alter table public.lj_produtos add column if not exists excluido boolean not null default false;
-- lj_dados passou a esconder produtos excluídos e lançamentos cancelados.
-- Funções novas: lj_produto_excluir(token,id), lj_mov_editar(token,id,data,descricao,valor), lj_fiado_editar(token,id,nome,data,valor).

-- Versão 37: WhatsApp de quem deve no fiado (para cobrar com Pix)
alter table public.lj_fiado add column if not exists fone text;
-- Funções novas: lj_vender2(...,p_fone) e lj_fiado_editar2(...,p_fone). As antigas continuam iguais.

-- Versão 39: fiado pago aos poucos (abater). Cada abatimento entra no caixa da loja no dia em que pagou.
alter table public.lj_fiado add column if not exists abatido numeric(10,2) not null default 0;

create or replace function public.lj_fiado_abater(p_token uuid, p_id uuid, p_valor numeric, p_data date)
returns void language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token); f record; saldo numeric; fim boolean; d date := coalesce(p_data,current_date);
begin
  select * into f from public.lj_fiado where id=p_id and loja_id=l and not pago and not cancelado for update;
  if f.id is null then return; end if;
  saldo := greatest(f.valor - f.abatido, 0);
  if coalesce(p_valor,0)<=0 or p_valor > saldo + 0.005 then raise exception 'dados'; end if;
  fim := p_valor >= saldo - 0.005;
  insert into public.lj_movs(loja_id,data,tipo,produto_id,produto,qtd,custo_unit,valor,descricao,fiado_id)
  values(l,d,'venda',f.produto_id,f.produto,case when fim then f.qtd else 0 end,case when fim then f.custo_unit else 0 end,p_valor,
         case when fim then 'Fiado pago: ' else 'Fiado (abateu): ' end||f.nome,f.id);
  update public.lj_fiado set abatido=abatido+p_valor, pago=fim, pago_em=case when fim then d else null end where id=f.id;
end $$;

-- PAGOU = paga o que falta
create or replace function public.lj_fiado_pagar(p_token uuid, p_id uuid, p_data date)
returns void language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token); f record;
begin
  select * into f from public.lj_fiado where id=p_id and loja_id=l and not pago and not cancelado;
  if f.id is null then return; end if;
  if f.valor - f.abatido <= 0 then
    update public.lj_fiado set pago=true, pago_em=coalesce(p_data,current_date) where id=f.id;
  else
    perform public.lj_fiado_abater(p_token,p_id,f.valor-f.abatido,p_data);
  end if;
end $$;

-- desfazer um pagamento de fiado tira o valor do abatido e o fiado volta a ficar em aberto
create or replace function public.lj_mov_cancelar(p_token uuid, p_id uuid)
returns void language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token); m record;
begin
  update public.lj_movs set cancelado=true where id=p_id and loja_id=l and not cancelado returning * into m;
  if m.id is null then return; end if;
  if m.tipo='venda' and m.fiado_id is not null then
    update public.lj_fiado set abatido=greatest(abatido-m.valor,0), pago=false, pago_em=null where id=m.fiado_id and loja_id=l;
  elsif m.tipo='venda' and m.produto_id is not null then
    update public.lj_produtos set qtd=qtd+m.qtd where id=m.produto_id and loja_id=l;
  end if;
  if m.tipo='saida' and m.produto_id is not null and m.descricao like 'Compra de mercadoria:%' then
    update public.lj_produtos set qtd=qtd-m.qtd where id=m.produto_id and loja_id=l;
  end if;
end $$;

-- editar o valor de um pagamento de fiado acerta o abatido
create or replace function public.lj_mov_editar(p_token uuid, p_id uuid, p_data date, p_descricao text, p_valor numeric)
returns void language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token); m record;
begin
  if coalesce(p_valor,-1)<0 then raise exception 'dados'; end if;
  select * into m from public.lj_movs where id=p_id and loja_id=l and not cancelado;
  if m.id is null then return; end if;
  update public.lj_movs set data=coalesce(p_data,data), valor=p_valor,
    descricao=case when tipo='venda' then descricao else coalesce(nullif(left(trim(p_descricao),120),''),descricao) end
   where id=p_id;
  if m.tipo='venda' and m.fiado_id is not null then
    update public.lj_fiado set abatido=greatest(abatido-m.valor+p_valor,0) where id=m.fiado_id and loja_id=l;
    update public.lj_fiado set pago = abatido >= valor, pago_em = case when abatido >= valor then coalesce(pago_em,coalesce(p_data,m.data)) else null end
     where id=m.fiado_id and loja_id=l and not cancelado;
  end if;
end $$;

-- lj_dados: cada fiado vem com a lista de pagamentos (pagtos)
create or replace function public.lj_dados(p_token uuid, p_de date, p_ate date)
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare l text := public._sessao(p_token);
begin
  return jsonb_build_object(
    'produtos', coalesce((select jsonb_agg(to_jsonb(p) order by lower(p.nome)) from public.lj_produtos p where p.loja_id=l and not p.excluido),'[]'),
    'movs', coalesce((select jsonb_agg(to_jsonb(m) order by m.data desc, m.criado_em desc) from public.lj_movs m where m.loja_id=l and not m.cancelado and m.data between p_de and p_ate),'[]'),
    'fiados', coalesce((select jsonb_agg(to_jsonb(f) || jsonb_build_object('pagtos',
        coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'data',m.data,'valor',m.valor) order by m.data, m.criado_em) from public.lj_movs m where m.fiado_id=f.id and m.loja_id=l and not m.cancelado),'[]'))
        order by f.pago, f.data desc, f.criado_em desc)
      from public.lj_fiado f where f.loja_id=l and not f.cancelado and (not f.pago or f.pago_em between p_de and p_ate)),'[]')
  );
end $$;

grant execute on function public.lj_fiado_abater(uuid,uuid,numeric,date) to anon, authenticated;


-- R-17 Versão 43: FIADO DA BARBEARIA (serviço feito, cliente paga depois, pode pagar aos poucos).
-- Só cria coisas novas (bb_*). Não muda nem apaga nada da agenda. Cada pagamento entra no Caixa no dia em que foi pago.
create table if not exists public.bb_fiado(
  id uuid primary key default gen_random_uuid(),
  loja_id text not null,
  agenda_id uuid,
  data date not null,
  hora text,
  nome text not null,
  fone text,
  servico text,
  barbeiro text,
  preco numeric(10,2) not null default 0,
  valor numeric(10,2) not null default 0,
  abatido numeric(10,2) not null default 0,
  pago boolean not null default false,
  pago_em date,
  cancelado boolean not null default false,
  criado_em timestamptz not null default now()
);
create table if not exists public.bb_fiado_pag(
  id uuid primary key default gen_random_uuid(),
  loja_id text not null,
  fiado_id uuid not null,
  data date not null,
  valor numeric(10,2) not null,
  cancelado boolean not null default false,
  criado_em timestamptz not null default now()
);
create index if not exists bb_fiado_loja on public.bb_fiado(loja_id,pago);
create index if not exists bb_fiado_pag_loja on public.bb_fiado_pag(loja_id,data);
alter table public.bb_fiado enable row level security;
alter table public.bb_fiado_pag enable row level security;
revoke all on public.bb_fiado, public.bb_fiado_pag from anon, authenticated;

-- anotar fiado a partir de um agendado (não mexe na agenda)
create or replace function public.bb_fiado_anotar(p_token uuid, p_agenda uuid, p_valor numeric)
returns uuid language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token); a record; v uuid;
begin
  if coalesce(p_valor,0)<=0 then raise exception 'dados'; end if;
  select * into a from public.agenda where id=p_agenda and loja_id=l;
  if a.id is null or a.recebido then raise exception 'dados'; end if;
  select id into v from public.bb_fiado where agenda_id=p_agenda and loja_id=l and not cancelado;
  if v is not null then return v; end if;
  insert into public.bb_fiado(loja_id,agenda_id,data,hora,nome,fone,servico,barbeiro,preco,valor)
  values(l,a.id,a.data,to_char(a.hora,'HH24:MI'),a.nome,a.fone,a.servico,a.barbeiro,coalesce(a.preco,0),p_valor) returning id into v;
  return v;
end $$;

-- lista: fiados em aberto + quitados nos últimos 60 dias, com os pagamentos
create or replace function public.bb_fiado_lista(p_token uuid)
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare l text := public._sessao(p_token);
begin
  return coalesce((select jsonb_agg(to_jsonb(f) || jsonb_build_object('pagtos',
      coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'data',p.data,'valor',p.valor) order by p.data,p.criado_em) from public.bb_fiado_pag p where p.fiado_id=f.id and p.loja_id=l and not p.cancelado),'[]'))
      order by f.pago, f.data desc, f.criado_em desc)
    from public.bb_fiado f where f.loja_id=l and not f.cancelado and (not f.pago or f.pago_em >= current_date-60)),'[]');
end $$;

-- pagou (tudo ou uma parte)
create or replace function public.bb_fiado_abater(p_token uuid, p_id uuid, p_valor numeric, p_data date)
returns void language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token); f record; falta numeric; fim boolean; d date := coalesce(p_data,current_date);
begin
  select * into f from public.bb_fiado where id=p_id and loja_id=l and not pago and not cancelado for update;
  if f.id is null then return; end if;
  falta := greatest(f.valor-f.abatido,0);
  if coalesce(p_valor,0)<=0 or p_valor > falta+0.005 then raise exception 'dados'; end if;
  fim := p_valor >= falta-0.005;
  insert into public.bb_fiado_pag(loja_id,fiado_id,data,valor) values(l,f.id,d,p_valor);
  update public.bb_fiado set abatido=abatido+p_valor, pago=fim, pago_em=case when fim then d else null end where id=f.id;
end $$;

-- desfazer um pagamento lançado errado (não apaga, só marca)
create or replace function public.bb_pag_cancelar(p_token uuid, p_id uuid)
returns void language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token); p record;
begin
  update public.bb_fiado_pag set cancelado=true where id=p_id and loja_id=l and not cancelado returning * into p;
  if p.id is null then return; end if;
  update public.bb_fiado set abatido=greatest(abatido-p.valor,0), pago=false, pago_em=null where id=p.fiado_id and loja_id=l;
end $$;

-- fiado anotado errado: só esconde (se ainda não pagou nada)
create or replace function public.bb_fiado_cancelar(p_token uuid, p_id uuid)
returns void language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token);
begin
  if exists(select 1 from public.bb_fiado_pag where fiado_id=p_id and loja_id=l and not cancelado) then raise exception 'dados'; end if;
  update public.bb_fiado set cancelado=true where id=p_id and loja_id=l and not pago;
end $$;

-- mudar o WhatsApp de quem deve
create or replace function public.bb_fiado_fone(p_token uuid, p_id uuid, p_fone text)
returns void language plpgsql security definer set search_path to '' as $$
declare l text := public._sessao(p_token);
begin
  update public.bb_fiado set fone=nullif(left(regexp_replace(coalesce(p_fone,''),'\D','','g'),15),'') where id=p_id and loja_id=l;
end $$;

-- Caixa: igual a antes (agenda executada pelo dia do atendimento) + pagamentos de fiado pelo dia do pagamento
create or replace function public.adm_caixa(p_token uuid, p_de date, p_ate date)
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare l text := public._sessao(p_token);
begin
  return jsonb_build_object(
    'entradas', coalesce((select jsonb_agg(e order by e->>'data', e->>'hora') from (
        select jsonb_build_object('data',x.data,'marcado',x.data,'recebido_em',x.recebido_em,'hora',to_char(x.hora,'HH24:MI'),'servico',x.servico,'barbeiro',x.barbeiro,
          'nome',x.nome,'valor',coalesce(x.valor,x.preco),'preco',x.preco,'vip',x.vip) e
        from (select a.*, coalesce(c.vip,false) as vip
              from public.agenda a left join public.clientes c on c.id = a.cliente_id
              where a.loja_id = l and a.recebido and a.data between p_de and p_ate) x
        union all
        select jsonb_build_object('data',p.data,'marcado',f.data,'hora',coalesce(f.hora,''),'servico',coalesce(f.servico,'Serviço')||' (fiado)','barbeiro',f.barbeiro,
          'nome',f.nome,'valor',p.valor,'preco',p.valor,'vip',false,'fiado',true)
        from public.bb_fiado_pag p join public.bb_fiado f on f.id=p.fiado_id
        where p.loja_id=l and not p.cancelado and p.data between p_de and p_ate) t), '[]'::jsonb),
    'saidas', coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'data',s.data,'descricao',s.descricao,'valor',s.valor,'barbeiro',s.barbeiro) order by s.data, s.criado)
      from public.saidas s where s.loja_id = l and s.data between p_de and p_ate), '[]'::jsonb));
end $$;

grant execute on function public.bb_fiado_anotar(uuid,uuid,numeric), public.bb_fiado_lista(uuid), public.bb_fiado_abater(uuid,uuid,numeric,date),
  public.bb_pag_cancelar(uuid,uuid), public.bb_fiado_cancelar(uuid,uuid), public.bb_fiado_fone(uuid,uuid,text) to anon, authenticated;
