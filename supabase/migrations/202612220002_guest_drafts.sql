-- Unpurchased media follows its draft when a guest signs in.
alter table gift_media drop constraint gift_media_draft_id_owner_id_fkey;
alter table gift_media add constraint gift_media_draft_id_owner_id_fkey foreign key(draft_id,owner_id) references gift_drafts(id,owner_id) on update cascade on delete cascade;
