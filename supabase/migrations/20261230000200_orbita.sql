alter table public.graduation_event
  drop constraint graduation_event_theme_check,
  add constraint graduation_event_theme_check check (theme in ('orbita', 'cartaz', 'aurora'));
