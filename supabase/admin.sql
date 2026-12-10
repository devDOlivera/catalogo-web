-- Convierte a un usuario en administrador de la tienda.
-- Antes: creá el usuario en Supabase > Authentication > Users > "Add user" > "Create new user"
-- (marcá "Auto Confirm User"). Después cambiá el email de abajo y corré esto en el SQL Editor.

insert into public.admins (user_id)
select id from auth.users where email = 'tu-email@ejemplo.com'
on conflict do nothing;

-- Para verificar: debería mostrar tu email.
select u.email from public.admins a join auth.users u on u.id = a.user_id;
