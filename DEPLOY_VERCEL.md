# 📺 Instrucciones para Desplegar CINEFILO en Vercel

## Requisitos Previos
- GitHub Account
- Vercel Account (crea una en https://vercel.com)
- Git instalado

---

## PASO 1: Prepara tu repositorio en GitHub

### 1.1 Sube tu proyecto a GitHub
```bash
# Abre PowerShell en tu carpeta del proyecto
cd "c:\Users\Alitas\Desktop\Nueva carpeta\cinefilo"

# Inicializa git
git init

# Agrega todos los archivos
git add .

# Realiza el commit
git commit -m "Proyecto Cinefilo listo para deploy"

# Agrega el repositorio remoto (reemplaza con tu usuario)
git remote add origin https://github.com/TU_USUARIO/cinefilo.git

# Sube a main branch
git branch -M main
git push -u origin main
```

---

## PASO 2: Conecta Vercel con tu GitHub

### 2.1 Abre Vercel y conecta tu proyecto
1. Ve a https://vercel.com/dashboard
2. Click en "Add New Project"
3. Selecciona "Import Git Repository"
4. Autoriza GitHub
5. Busca tu repositorio "cinefilo"
6. Click en "Import"

### 2.2 Configura las variables de entorno (si necesitas)
- Deja en blanco por ahora (puede configurarse después)
- Click "Deploy"

---

## PASO 3: Verifica que todo funcione

### 3.1 Espera a que Vercel compile
- Vercel automáticamente detectará `vercel.json`
- Instalará dependencias
- Desplegará tu app

### 3.2 Prueba el sitio
Una vez deployado, Vercel te dará una URL como:
```
https://cinefilo-xxxxx.vercel.app/
```

**¡Abre esa URL en cualquier navegador desde cualquier dispositivo!**

---

## PASO 4: Prueba que el Backend funciona

### 4.1 Verifica que la API responda
Abre en tu navegador:
```
https://tu-app.vercel.app/api/test
```

Deberías ver:
```json
{"message": "Backend funcionando correctamente"}
```

### 4.2 Prueba agregar una película
- Abre https://tu-app.vercel.app/
- Click en "AGREGAR"
- Completa el formulario
- ¡Verifica que aparezca en la página!

---

## ⚠️ IMPORTANTE: Almacenamiento de Imágenes

**PROBLEMA**: En Vercel, los archivos guardados en `/imagenes` se pierden después de que finaliza el despliegue (serverless no tiene storage persistente).

**SOLUCIONES**:

### Opción A: Usar un servicio externo (Recomendado)
1. **Cloudinary** (Gratis hasta 25GB)
   - https://cloudinary.com
   - Modifica `backend/server.js` para subir a Cloudinary en lugar de local
   - (Te ayudamos si necesitas)

2. **Firebase Storage** (Gratis)
   - https://firebase.google.com
   - Integra con tu backend

### Opción B: Usar base de datos
1. Usa MongoDB Atlas (Gratis)
2. Guarda URLs de imágenes en la base de datos
3. Mantén las imágenes en un CDN

### Opción C: Para prueba rápida (Sin persistencia)
- Simplemente sube el proyecto
- Los datos se pierden al reiniciar el servidor
- Perfecto para demostración

---

## Comandos útiles

### Ver logs en Vercel
```bash
vercel logs cinefilo
```

### Redeployer manualmente
```bash
vercel --prod
```

### Ver estado
```bash
vercel status
```

---

## Solución de Problemas

### ❌ "Cannot find module 'express'"
- El problema es que node_modules no está subido a GitHub
- **Solución**: Vercel instala automáticamente `npm install`
- No incluyas `node_modules` en tu repositorio (ya está en `.gitignore`)

### ❌ "404 - Not Found" en /api
- Verifica que `vercel.json` esté en la raíz
- Verifica que `api/index.js` exista
- Revisa los logs en Vercel dashboard

### ❌ Las imágenes no se guardan
- Es normal en Vercel (sin almacenamiento persistente)
- Usa Cloudinary o Firebase (ver arriba)

### ❌ CORS Error
- El backend ya tiene CORS habilitado
- Si aún ves error, revisa la consola del navegador

---

## ✅ ¡Listo!

Una vez desplegado, puedes:
- ✅ Abrir el link en cualquier navegador
- ✅ Acceder desde cualquier dispositivo (PC, tablet, móvil)
- ✅ Agregar películas
- ✅ Filtrar por categoría
- ✅ Marcar favoritos

**Tu app está en vivo en Internet** 🎉

---

## Contacto y Cambios

Si necesitas hacer cambios:
1. Edita los archivos localmente
2. `git add .` → `git commit -m "mensaje"` → `git push`
3. Vercel redeploya automáticamente

---

## Alternativas si tienes problemas

Si Vercel no funciona, puedes usar:
- **Railway.app** (Mejor para Node.js)
- **Render.com** (Gratis, con limitaciones)
- **Heroku** (Requiere tarjeta de crédito pero es más confiable)

¿Necesitas ayuda con alguno de estos pasos? 🚀
