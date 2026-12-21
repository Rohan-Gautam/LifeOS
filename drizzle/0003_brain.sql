create schema if not exists mem;
--> statement-breakpoint
create schema if not exists agent;
--> statement-breakpoint
create schema if not exists health;
--> statement-breakpoint
create schema if not exists cal;
--> statement-breakpoint
create schema if not exists plans;
--> statement-breakpoint
create function core.new_id() returns text language sql volatile as $$
select (lpad(to_hex(floor(extract(epoch from clock_timestamp())*1000)::bigint),12,'0')||'7'||substr(replace(gen_random_uuid()::text,'-',''),14))::uuid::text $$;
--> statement-breakpoint
create function core.bump() returns trigger language plpgsql as $$ begin new.updated_at=clock_timestamp(); new.version=old.version+1; return new; end $$;
--> statement-breakpoint
alter table users add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table sessions add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table user_settings add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table saved_themes add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table goals add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table milestones add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table tasks add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table habits add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table habit_logs add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table streak_freezes add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table job_applications add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table job_events add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table study_topics add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table study_sessions add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table leetcode_counters add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table transactions add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table money_goals add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table rdr_items add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table captures add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table daily_logs add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table reviews add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table rewards add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table activity_events add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table core.assets add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
alter table core.landing add column version integer not null default 1, add column deleted_at timestamptz;
--> statement-breakpoint
create table core.audit_log (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
actor text not null,action text not null,entity text not null,entity_id text not null,before_data jsonb,after_data jsonb,at timestamptz not null default now());
--> statement-breakpoint
create index on core.audit_log(user_id,created_at desc);
--> statement-breakpoint
create table core.events (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
topic text not null,payload jsonb not null,available_at timestamptz not null default now(),attempts int not null default 0,sent_at timestamptz);
--> statement-breakpoint
create index on core.events(user_id,created_at desc);
--> statement-breakpoint
create table core.integrations (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
provider text not null,status text not null default 'disabled',encrypted_credentials text,sync_cursor text,unique(user_id,provider));
--> statement-breakpoint
create index on core.integrations(user_id,created_at desc);
--> statement-breakpoint
create table mem.entities (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
kind text not null check(kind in ('person','org','project','place','topic','device','goal','habit')),name text not null,aliases text[] not null default '{}',attributes jsonb not null default '{}',linked_table text,linked_id text);
--> statement-breakpoint
create index on mem.entities(user_id,created_at desc);
--> statement-breakpoint
create table mem.relations (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
src text not null,dst text not null,type text not null,strength real check(strength between 0 and 1),valid_from timestamptz,valid_to timestamptz,source text,foreign key(user_id,src) references mem.entities(user_id,id) on delete restrict,foreign key(user_id,dst) references mem.entities(user_id,id) on delete restrict);
--> statement-breakpoint
create index on mem.relations(user_id,created_at desc);
--> statement-breakpoint
create table mem.memories (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
type text not null check(type in ('fact','preference','episode','reflection','instruction','decision','summary')),content_md text not null check(length(content_md) between 1 and 20000),summary text,occurred_at timestamptz not null default now(),valid_from timestamptz,valid_to timestamptz,importance int not null default 5 check(importance between 1 and 10),confidence real not null default 1 check(confidence between 0 and 1),sensitivity text not null default 'normal' check(sensitivity in ('normal','private','secret')),source text not null check(source in ('user_stated','observed','inferred','imported','system')),source_ref text,superseded_by text,tombstoned_at timestamptz,confirmed_at timestamptz,tags text[] not null default '{}',created_by text not null default 'owner',foreign key(user_id,superseded_by) references mem.memories(user_id,id) on delete restrict);
--> statement-breakpoint
create index on mem.memories(user_id,created_at desc);
--> statement-breakpoint
create table mem.memory_entities (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
memory_id text not null,entity_id text not null,foreign key(user_id,memory_id) references mem.memories(user_id,id) on delete cascade,foreign key(user_id,entity_id) references mem.entities(user_id,id) on delete cascade,unique(memory_id,entity_id));
--> statement-breakpoint
create index on mem.memory_entities(user_id,created_at desc);
--> statement-breakpoint
create table mem.memory_links (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
src text not null,dst text not null,type text not null,foreign key(user_id,src) references mem.memories(user_id,id) on delete cascade,foreign key(user_id,dst) references mem.memories(user_id,id) on delete cascade);
--> statement-breakpoint
create index on mem.memory_links(user_id,created_at desc);
--> statement-breakpoint
create table mem.embeddings (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
memory_id text not null,model text not null,dim int not null check(dim>0),embedding real[] not null,check(cardinality(embedding)=dim),foreign key(user_id,memory_id) references mem.memories(user_id,id) on delete cascade,unique(memory_id,model));
--> statement-breakpoint
create index on mem.embeddings(user_id,created_at desc);
--> statement-breakpoint
create table mem.conversations (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
channel text not null check(channel in ('web','voice','chat','cli','system')),started_at timestamptz not null default now(),ended_at timestamptz,summary text,model_used text);
--> statement-breakpoint
create index on mem.conversations(user_id,created_at desc);
--> statement-breakpoint
create table mem.messages (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
conversation_id text not null,role text not null,content text not null,tool_calls jsonb,tokens int,model text,foreign key(user_id,conversation_id) references mem.conversations(user_id,id) on delete restrict);
--> statement-breakpoint
create index on mem.messages(user_id,created_at desc);
--> statement-breakpoint
create table mem.daily_digests (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
day_key date not null,summary_md text not null,highlights jsonb,unique(user_id,day_key));
--> statement-breakpoint
create index on mem.daily_digests(user_id,created_at desc);
--> statement-breakpoint
create table mem.documents (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
title text not null,kind text not null check(kind in ('html','md','pdf')),asset_id text,summary text,tags text[] not null default '{}');
--> statement-breakpoint
create index on mem.documents(user_id,created_at desc);
--> statement-breakpoint
create table mem.document_chunks (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
document_id text not null,ordinal int not null,content text not null,embedding real[],foreign key(user_id,document_id) references mem.documents(user_id,id) on delete cascade);
--> statement-breakpoint
create index on mem.document_chunks(user_id,created_at desc);
--> statement-breakpoint
create table agent.agents (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
name text not null default 'Alice',persona jsonb not null default '{}',voice jsonb,unique(user_id,name));
--> statement-breakpoint
create index on agent.agents(user_id,created_at desc);
--> statement-breakpoint
create table agent.persona_versions (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
agent_id text not null,prompt text not null,style_rules jsonb,foreign key(user_id,agent_id) references agent.agents(user_id,id) on delete restrict);
--> statement-breakpoint
create index on agent.persona_versions(user_id,created_at desc);
--> statement-breakpoint
create table agent.model_adapters (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
provider text not null,model text not null,params jsonb,priority int not null default 1,enabled boolean not null default false);
--> statement-breakpoint
create index on agent.model_adapters(user_id,created_at desc);
--> statement-breakpoint
create table agent.preferences (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
scope text not null,key text not null,value jsonb not null,learned_from text,unique(user_id,scope,key));
--> statement-breakpoint
create index on agent.preferences(user_id,created_at desc);
--> statement-breakpoint
create table agent.playbooks (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
name text not null,trigger_description text,steps_md text not null,created_from_conversation text);
--> statement-breakpoint
create index on agent.playbooks(user_id,created_at desc);
--> statement-breakpoint
create table agent.tools (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
name text not null,schema jsonb not null default '{}',enabled boolean not null default false,risk_level text not null default 'high',requires_confirmation boolean not null default true,check(risk_level in ('low','medium','high')),check(risk_level='low' or requires_confirmation),unique(user_id,name));
--> statement-breakpoint
create index on agent.tools(user_id,created_at desc);
--> statement-breakpoint
create table agent.tool_calls (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
tool text not null,args jsonb,result jsonb,status text not null,latency int,idempotency_key text,unique(user_id,idempotency_key));
--> statement-breakpoint
create index on agent.tool_calls(user_id,created_at desc);
--> statement-breakpoint
create table agent.pending_actions (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
action text not null,details jsonb not null default '{}',status text not null default 'pending' check(status in ('pending','approved','rejected')),resolved_at timestamptz);
--> statement-breakpoint
create index on agent.pending_actions(user_id,created_at desc);
--> statement-breakpoint
create table agent.triggers (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
name text not null,cron text,conditions jsonb,enabled boolean not null default false);
--> statement-breakpoint
create index on agent.triggers(user_id,created_at desc);
--> statement-breakpoint
create table agent.proactive_rules (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
trigger_id text,conditions jsonb,quiet_hours jsonb,enabled boolean not null default false);
--> statement-breakpoint
create index on agent.proactive_rules(user_id,created_at desc);
--> statement-breakpoint
create table agent.notifications (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
channel text not null,status text not null default 'pending',content text not null,scheduled_for timestamptz not null,sent_at timestamptz,dedupe_key text not null,unique(user_id,dedupe_key));
--> statement-breakpoint
create index on agent.notifications(user_id,created_at desc);
--> statement-breakpoint
create table agent.checkins (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
day_key date not null,questions jsonb not null,answers jsonb not null);
--> statement-breakpoint
create index on agent.checkins(user_id,created_at desc);
--> statement-breakpoint
create table agent.api_tokens (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
name text not null,token_hash text not null unique,scopes text[] not null,expires_at timestamptz not null,last_used timestamptz,minute_key bigint not null default 0,requests int not null default 0);
--> statement-breakpoint
create index on agent.api_tokens(user_id,created_at desc);
--> statement-breakpoint
create table agent.requests (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
token_id text not null,key text not null,signature text not null,resource text not null,ref_id text not null,unique(token_id,key));
--> statement-breakpoint
create index on agent.requests(user_id,created_at desc);
--> statement-breakpoint
create table health.meals (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
day_key date not null,slot text,name text not null,protein_g numeric,tags text[]);
--> statement-breakpoint
create index on health.meals(user_id,created_at desc);
--> statement-breakpoint
create table health.workouts (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
day_key date not null,name text not null,minutes int check(minutes>0),note text);
--> statement-breakpoint
create index on health.workouts(user_id,created_at desc);
--> statement-breakpoint
create table cal.events (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
external_id text not null,etag text,title text not null,starts_at timestamptz not null,ends_at timestamptz not null,check(ends_at>=starts_at),unique(user_id,external_id));
--> statement-breakpoint
create index on cal.events(user_id,created_at desc);
--> statement-breakpoint
create table plans.roadmap_templates (
id text primary key default core.new_id(),user_id text not null references public.users(id) on delete restrict,
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,deleted_at timestamptz,unique(user_id,id),
name text not null,template jsonb not null);
--> statement-breakpoint
create index on plans.roadmap_templates(user_id,created_at desc);
--> statement-breakpoint
create trigger update_stamp before update on users for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on sessions for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on user_settings for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on saved_themes for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on goals for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on milestones for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on tasks for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on habits for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on habit_logs for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on streak_freezes for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on job_applications for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on job_events for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on study_topics for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on study_sessions for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on leetcode_counters for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on transactions for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on money_goals for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on rdr_items for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on captures for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on daily_logs for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on reviews for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on rewards for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on activity_events for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on core.assets for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on core.landing for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on core.audit_log for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on core.events for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on core.integrations for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on mem.entities for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on mem.relations for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on mem.memories for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on mem.memory_entities for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on mem.memory_links for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on mem.embeddings for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on mem.conversations for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on mem.messages for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on mem.daily_digests for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on mem.documents for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on mem.document_chunks for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on agent.agents for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on agent.persona_versions for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on agent.model_adapters for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on agent.preferences for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on agent.playbooks for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on agent.tools for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on agent.tool_calls for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on agent.pending_actions for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on agent.triggers for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on agent.proactive_rules for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on agent.notifications for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on agent.checkins for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on agent.api_tokens for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on agent.requests for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on health.meals for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on health.workouts for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on cal.events for each row execute function core.bump();
--> statement-breakpoint
create trigger update_stamp before update on plans.roadmap_templates for each row execute function core.bump();
--> statement-breakpoint
alter table tasks add column entity_id text,add foreign key(user_id,entity_id) references mem.entities(user_id,id) on delete restrict;
--> statement-breakpoint
alter table habits add column entity_id text,add foreign key(user_id,entity_id) references mem.entities(user_id,id) on delete restrict;
--> statement-breakpoint
alter table goals add column entity_id text,add foreign key(user_id,entity_id) references mem.entities(user_id,id) on delete restrict;
--> statement-breakpoint
do $$ begin if exists(select 1 from pg_available_extensions where name='pg_trgm') then create extension if not exists pg_trgm; end if; exception when insufficient_privilege or feature_not_supported or undefined_file then null; end $$;
--> statement-breakpoint
do $$ begin if exists(select 1 from pg_available_extensions where name='citext') then create extension if not exists citext; end if; exception when insufficient_privilege or feature_not_supported or undefined_file then null; end $$;
--> statement-breakpoint
do $$ begin if exists(select 1 from pg_available_extensions where name='unaccent') then create extension if not exists unaccent; end if; exception when insufficient_privilege or feature_not_supported or undefined_file then null; end $$;
--> statement-breakpoint
do $$ begin if exists(select 1 from pg_available_extensions where name='vector') then create extension if not exists vector; end if; exception when insufficient_privilege or feature_not_supported or undefined_file then null; end $$;
--> statement-breakpoint
do $$ begin
if exists(select 1 from pg_extension where extname='pg_trgm') then
create index memory_trgm on mem.memories using gin(content_md gin_trgm_ops);
create index entity_trgm on mem.entities using gin(name gin_trgm_ops);
end if;
if exists(select 1 from pg_extension where extname='vector') then
execute 'create index memory_vec384 on mem.embeddings using hnsw ((embedding::vector(384)) vector_cosine_ops) where dim=384';
end if;end $$;
--> statement-breakpoint
create index memory_search on mem.memories using gin(to_tsvector('simple',content_md));
--> statement-breakpoint
create index entity_search on mem.entities using gin(to_tsvector('simple',name));
--> statement-breakpoint
create index memory_time on mem.memories(user_id,occurred_at desc) where deleted_at is null;
--> statement-breakpoint
create index event_queue on core.events(available_at) where sent_at is null;
--> statement-breakpoint
create index approvals on agent.pending_actions(user_id,status);
--> statement-breakpoint
create function core.record_change() returns trigger language plpgsql as $$
declare prev jsonb; curr jsonb; target jsonb; kind text; actor_name text;
begin
prev=to_jsonb(old)-'token_hash'-'encrypted_credentials';
curr=to_jsonb(new)-'token_hash'-'encrypted_credentials';
target=coalesce(curr,prev);
if tg_table_name='api_tokens' and tg_op='UPDATE' and old.deleted_at is not distinct from new.deleted_at then return null; end if;
actor_name=coalesce(nullif(current_setting('app.actor',true),''),'owner');
kind=case when tg_table_name='tasks' and curr->>'status'='done' and prev->>'status' is distinct from 'done' then 'task.completed'
when tg_table_name='habit_logs' and tg_op!='DELETE' then 'habit.logged'
when tg_table_name='memories' and tg_op='INSERT' then 'memory.created'
when tg_table_name='checkins' then 'checkin.answered'
else tg_table_name||'.'||lower(tg_op) end;
insert into core.audit_log(user_id,actor,action,entity,entity_id,before_data,after_data)
values(target->>'user_id',actor_name,kind,tg_table_schema||'.'||tg_table_name,target->>'id',prev,curr);
insert into core.events(user_id,topic,payload) values(target->>'user_id',kind,jsonb_build_object('id',target->>'id','version',target->'version'));
return null;
end $$;
--> statement-breakpoint
create trigger audit_event after insert or update or delete on user_settings for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on saved_themes for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on goals for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on milestones for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on tasks for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on habits for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on habit_logs for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on streak_freezes for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on job_applications for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on job_events for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on study_topics for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on study_sessions for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on leetcode_counters for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on transactions for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on money_goals for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on rdr_items for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on captures for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on daily_logs for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on reviews for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on rewards for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on activity_events for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on core.assets for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on core.landing for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on core.integrations for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on mem.entities for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on mem.relations for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on mem.memories for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on mem.memory_entities for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on mem.memory_links for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on mem.embeddings for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on mem.conversations for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on mem.messages for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on mem.daily_digests for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on mem.documents for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on mem.document_chunks for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on agent.agents for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on agent.persona_versions for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on agent.model_adapters for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on agent.preferences for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on agent.playbooks for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on agent.tools for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on agent.tool_calls for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on agent.pending_actions for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on agent.triggers for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on agent.proactive_rules for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on agent.notifications for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on agent.checkins for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on agent.api_tokens for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on health.meals for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on health.workouts for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on cal.events for each row execute function core.record_change();
--> statement-breakpoint
create trigger audit_event after insert or update or delete on plans.roadmap_templates for each row execute function core.record_change();
--> statement-breakpoint
create view mem.recall as select * from mem.memories where deleted_at is null and tombstoned_at is null and superseded_by is null and (source<>'inferred' or confirmed_at is not null) and (valid_from is null or valid_from<=now()) and (valid_to is null or valid_to>now());
--> statement-breakpoint
create function mem.on_this_day(owner_id text,m int,d int) returns setof mem.recall language sql stable as $$
select r.* from mem.recall r join users u on u.id=r.user_id where r.user_id=owner_id and extract(month from r.occurred_at at time zone u.timezone)=m and extract(day from r.occurred_at at time zone u.timezone)=d $$;
--> statement-breakpoint
create view mem.timeline as
select user_id,'activity:'||id id,at occurred_at,type title from activity_events where deleted_at is null
union all select user_id,'day:'||id,closed_at,coalesce(note,'Day closed') from daily_logs where closed_at is not null and deleted_at is null
union all select user_id,'task:'||id,completed_at,title from tasks where completed_at is not null and deleted_at is null
union all select user_id,'study:'||id,created_at,minutes::text||' minutes studied' from study_sessions where deleted_at is null
union all select user_id,'money:'||id,created_at,kind||' · '||category from transactions where deleted_at is null
union all select user_id,'chat:'||id,started_at,coalesce(summary,'Conversation') from mem.conversations where deleted_at is null
union all select user_id,'memory:'||id,occurred_at,coalesce(summary,content_md) from mem.recall where sensitivity='normal';
