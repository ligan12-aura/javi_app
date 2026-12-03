# Consulta · Ps. Javi

App web para llevar una consulta de psicología en tres lugares de atención: **Centro Rehabilita-Sion**, **Colegio Bethelhouse** y **pacientes particulares**. Funciona en celular, tablet y computador, y se puede instalar como app.

- **Agenda** tipo calendario (mes, semana, día y lista). Cada sesión tiene paciente, lugar, sala, horario y estado (agendada, realizada, cancelada, no asistió). Se puede repetir cada semana.
- **Pacientes**: ficha con datos personales, apoderado, colegio, modalidad de cobro (por sesión o mensualidad), información clínica e historial de sesiones, registros y pagos.
- **Registros de sesión** separados por lugar, con la lista de sesiones que aún no tienen registro.
- **Control mensual**: por paciente y por lugar, cuántas sesiones se hicieron, cuánto se cobra, cuánto se pagó y el saldo.
- **Respaldo**: descarga e importación en JSON.

Página: https://ligan12-aura.github.io/javi_app/

## Cómo se guardan los datos

- **Sin configurar** la app funciona en *modo local*: los datos quedan solo en ese navegador.
- **Con Supabase** (recomendado) los datos quedan en la nube, protegidos con correo y contraseña, y se ven igual en el celular y el computador.

El repositorio es público pero **no contiene datos de pacientes**. Los datos viven en Supabase o en el navegador. La carpeta `datos/` y los PDF están excluidos en `.gitignore`.

## Supabase

**Ya conectado** (03-12-2026) al proyecto *Consulta Ps Javi* (`cvmrjxgvmhejziuzxpcm`, São Paulo): tabla `items` con RLS, registro público desactivado, Site URL apuntando a GitHub Pages. La psicóloga recibió una invitación por correo para crear su contraseña. Para agregar o reinvitar usuarios: Supabase → Authentication → Users.

Pasos de referencia si hubiera que montarlo de nuevo en otro proyecto:

1. Crea una cuenta gratis en https://supabase.com y un proyecto nuevo (región: São Paulo). Guarda la contraseña de la base de datos en un lugar seguro.
2. En el proyecto, abre **SQL Editor → New query**, pega todo el contenido de [`supabase/schema.sql`](supabase/schema.sql) y presiona **Run**. Crea la tabla y las reglas de seguridad (cada usuaria solo ve sus propios datos).
3. Abre **Authentication → Users → Add user → Create new user**. Escribe el correo y la contraseña de la psicóloga y marca *Auto Confirm User*.
4. Abre **Authentication → Sign In / Providers** y desactiva **Allow new users to sign up**, para que nadie más pueda crear cuentas.
5. Abre **Authentication → URL Configuration** y en *Site URL* pon `https://ligan12-aura.github.io/javi_app/` (sirve para el correo de “olvidé mi contraseña”).
6. Abre **Project Settings → API** y copia *Project URL* y la clave **anon / publishable**. Pégalas en [`js/config.js`](js/config.js). **Nunca** pegues la clave `service_role` / `secret`.
7. Sube el cambio (`git commit` + `git push`). Al abrir la página aparecerá la pantalla de ingreso.

## Importar el horario de Rehabilita-Sion

El horario de diciembre 2026 (celdas verdes del PDF) está convertido en `datos/sion-diciembre-2026.json`: 10 pacientes y 35 sesiones. Ese archivo **no se sube** al repositorio. Para cargarlo: **Ajustes → Importar archivo**. Después completa en cada ficha el valor de la sesión o la mensualidad.

En el PDF hay una nota suelta (“miércoles a las 18:00 Agustín”) que no se importó porque no indica sala ni fecha.

## Instalar en el celular

- **iPhone / iPad**: abrir la página en Safari → Compartir → *Agregar a inicio*.
- **Android**: Chrome → menú ⋮ → *Instalar aplicación*.

## Desarrollo

Sin compilación: HTML, CSS y JavaScript con módulos. Para probar en el computador:

```
python -m http.server 5530
```

y abrir http://localhost:5530. Al publicar cambios, sube `VERSION` en `sw.js` para que los celulares descarguen la versión nueva.

Estructura: `js/app.js` (arranque, ingreso y rutas), `js/store.js` (datos: Supabase o local), `js/calc.js` (conteo y cobros), `js/forms.js` (formularios), `js/views/*` (pantallas), `css/app.css` (diseño).
