alter table products
  add column if not exists images text[] not null default '{}';

update products
set images = array[image]
where image is not null and cardinality(images) = 0;