# kata-frontend

Aplicación web de la Plataforma de Evaluación Técnica, en Angular. El administrador crea assessments con un asistente de tres pasos y consulta resultados; el candidato resuelve las preguntas en un editor de código (Monaco) con temporizador.

> Documentación central del proyecto: **[kata-documentation](https://github.com/1Nicolas8/kata-documentation)**

## Requisitos

- Node.js 24 y npm 11
- El API de [kata-backend](https://github.com/1Nicolas8/kata-backend) en `http://localhost:3000` (el servidor de desarrollo reenvía `/api` allí con `proxy.conf.json`)

Para levantar todo junto, usa el Docker Compose de [kata-iac](https://github.com/1Nicolas8/kata-iac/tree/main/local).

## Ejecutar y probar

```sh
npm ci
npm start                # servidor de desarrollo en http://localhost:4200
npm run build            # compilación de producción en dist/
npm test                 # pruebas unitarias con Vitest
npm run test:coverage    # pruebas con cobertura
```

## Estructura

```
src/app/
  features/
    authentication/      Inicio de sesión
    administration/      Assessments, asistente de creación y edición, candidatos y resultados
    presentation/        Presentación del assessment por el candidato
  shared/                Componentes reutilizables (editor de código, temporizador, diálogos)
src/styles/              Variables de diseño y estilos globales
public/                  Recursos estáticos
nginx.conf               Servidor de la imagen: sirve la app y reenvía /api/
Dockerfile               Imagen de producción (Nginx sin privilegios)
```

La aplicación usa componentes independientes con señales y sin `zone.js`.
