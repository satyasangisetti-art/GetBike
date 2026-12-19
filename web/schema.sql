create table profiles(id text primary key,name text not null,role text not null check(role in ('Renter','Owner','Admin')), suspended integer default 0);
create table bikes(id integer generated always as identity primary key,owner text references profiles,name text not null,city text not null,type text not null check(type in ('Road','Hybrid','Mountain')),color text not null,price integer not null check(price between 1 and 100000),notes text,active integer default 1,approved integer default 0);
create table trips(id integer generated always as identity primary key,bike integer references bikes,renter text references profiles,start date not null,finish date not null,total integer not null,canceled integer default 0,stage text default 'Confirmed',check(finish>=start));
create table reviews(trip integer primary key references trips,rating integer check(rating between 1 and 5),comment text not null);
create table audit(actor text references profiles,action text,target text,created_at timestamp default current_timestamp);
create index trips_by_renter on trips(renter);
create index bikes_by_owner on bikes(owner);
-- PostgreSQL only
create extension if not exists btree_gist;
alter table trips add constraint no_overlap exclude using gist (bike with =, daterange(start,finish,'[]') with &&) where(canceled=0);
alter table profiles enable row level security;
alter table bikes enable row level security;
alter table trips enable row level security;
alter table reviews enable row level security;
alter table audit enable row level security;
revoke all on profiles,bikes,trips,reviews,audit from anon,authenticated;
