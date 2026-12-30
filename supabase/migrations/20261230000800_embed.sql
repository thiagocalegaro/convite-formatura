alter table public.graduation_event drop constraint valid_event_details,
  add constraint valid_event_details check (
    jsonb_typeof(details) = 'object'
    and details ?& array['name','course','day','month','year','weekday','time','place','city','deadline']
    and details - array['name','course','day','month','year','weekday','time','place','city','deadline','mapsUrl','embedUrl'] = '{}'::jsonb
    and not jsonb_path_exists(details, '$.* ? (@.type() != "string" || @ == "")')
  );
