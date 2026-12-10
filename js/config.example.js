// Configuración de conexión.
// Dejá los dos valores vacíos para usar el modo de prueba (datos guardados solo en este navegador).
// Para usar Supabase, copiá los valores desde Supabase > Project Settings > API:
//   supabaseUrl:     "Project URL"            (ej: https://abcdefgh.supabase.co)
//   supabaseAnonKey: "anon public" / "Publishable key"
// Estas dos claves son públicas por diseño: la seguridad la dan los permisos del archivo supabase/schema.sql.
// NUNCA pongas acá la "service_role" / "secret key".
window.CATALOGO_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: ''
};