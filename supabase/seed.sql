with catalog(code,slug,name,description,price,days,photos,occasions) as (values
  ('CWL001','secret-letter','Secret Love Letter','Break a wax seal to uncover a handwritten note and a sunset memory.',4900,7,2,'Love,Anniversary'),
  ('CWL002','midnight-birthday','Midnight Birthday','Count down to midnight with balloons and your favourite photos.',9900,30,5,'Birthday'),
  ('CWL003','birthday-cake','Virtual Birthday Cake','Turn on the lights, make a wish and cut a pink layer cake.',14900,30,6,'Birthday,Family'),
  ('CWL004','gift-box','Open Your Gift','Untie a ribbon to find a stack of little surprises.',9900,30,5,'Special Moments,Birthday,Family'),
  ('CWL005','love-story','Our Love Story','Scroll through your firsts, together, day by day.',19900,90,12,'Anniversary,Love'),
  ('CWL006','scrapbook','Memory Scrapbook','Turn the pages of a hand-taped family album.',19900,90,12,'Family,Friendship,Special Moments'),
  ('CWL007','reasons','Reasons I Love You','Draw a new reason from a personal deck of up to 100 cards.',14900,30,5,'Love,Anniversary'),
  ('CWL008','universe','Our Little Universe','Connect memory stars to draw your own constellation.',24900,90,10,'Love,Special Moments'),
  ('CWL009','playlist','Forever Playlist','Play a miniature record collection with a photo for each track.',14900,30,8,'Love,Friendship'),
  ('CWL010','scratch-card','Scratch My Heart','Scratch away silver foil for little notes and surprise pictures.',9900,30,4,'Love,Special Moments'),
  ('CWL011','puzzle','Puzzle of Memories','Put a favourite picture back together to unlock a secret.',14900,30,5,'Special Moments,Friendship,Love'),
  ('CWL012','friendship','Best Friend Forever','Relive the jokes, take a quiz and earn a friendship certificate.',9900,30,8,'Friendship'),
  ('CWL013','apology','Please Forgive Me','A gentle apology with room to respond at your own pace.',7900,30,3,'Apology'),
  ('CWL014','cinema','Cinematic Memories','Choose a viewer and explore chapters of your very own film.',29900,180,20,'Anniversary,Special Moments,Family'),
  ('CWL015','wedding','Wedding Invitation','Open a floral invitation with ceremony times, directions and RSVP.',49900,180,15,'Wedding'),
  ('CWL016','new-year','New Year 2027 · Premium','See your photos turn into flowers and love notes between a midnight countdown and fireworks.',24900,30,12,'New Year,Love'),
  ('CWL017','new-year-classic','New Year 2027 · Classic','Count down together, revisit your year in photos and open a personal letter under the fireworks.',14900,30,6,'New Year,Love')
), inserted as (
insert into templates(code,slug,name,description,published)
select code,slug,name,description,true from catalog
on conflict(code) do update set name=excluded.name,description=excluded.description returning id,code
), versions as (
insert into template_versions(template_id,version,price_paise,validity_days,max_photos,published)
select i.id,1,c.price,c.days,c.photos,true from inserted i join catalog c using(code)
on conflict(template_id,version) do nothing
), cats as (
insert into categories(name,published) select distinct unnest(string_to_array(occasions,',')),true from catalog
on conflict(name) do update set name=excluded.name returning id,name
)
insert into template_categories(template_id,category_id)
select i.id,k.id from inserted i join catalog c using(code) join cats k on k.name=any(string_to_array(c.occasions,','))
on conflict do nothing;
