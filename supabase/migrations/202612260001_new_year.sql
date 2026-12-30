with catalog(code,slug,name,description,price,days,photos,occasions) as (values
  ('CWL016','new-year','New Year 2027 · Premium','See your photos turn into flowers and love notes between a midnight countdown and fireworks.',24900,30,12,'New Year,Love'),
  ('CWL017','new-year-classic','New Year 2027 · Classic','Count down together, revisit your year in photos and open a personal letter under the fireworks.',14900,30,6,'New Year,Love')
), inserted as (
insert into templates(code,slug,name,description,published)
select code,slug,name,description,true from catalog
on conflict(code) do update set name=excluded.name,description=excluded.description returning id,code
), versions as (
insert into template_versions(template_id,version,renderer_version,price_paise,validity_days,max_photos,published)
select i.id,1,1,c.price,c.days,c.photos,true from inserted i join catalog c using(code)
on conflict(template_id,version) do nothing
), cats as (
insert into categories(name,published) select distinct unnest(string_to_array(occasions,',')),true from catalog
on conflict(name) do update set name=excluded.name returning id,name
)
insert into template_categories(template_id,category_id)
select i.id,k.id from inserted i join catalog c using(code) join cats k on k.name=any(string_to_array(c.occasions,','))
on conflict do nothing;
