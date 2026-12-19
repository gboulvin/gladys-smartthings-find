# SmartThings Find

Rastreadores Samsung SmartTag y Galaxy: ubicación y batería con SmartThings Find

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **SmartThings Find** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

1. Inicie sesión en [smartthingsfind.samsung.com](https://smartthingsfind.samsung.com) con su cuenta Samsung.
2. En las herramientas de desarrollo del navegador, copie el valor de la cookie `JSESSIONID` de ese sitio.
3. Péguelo en **Cookie de sesión** en la pestaña Configuración de la integración y haga clic en **Probar la conexión**.

Opcional: el umbral de batería baja (20 % por defecto) y el intervalo de actualización (5 minutos por defecto). La sesión caduca de vez en cuando: cuando el estado se ponga en rojo, pegue una cookie nueva. La cookie se guarda como secreto y nunca se registra.

Samsung no publica una API oficial para SmartThings Find: la integración lee el mismo servicio web que el sitio, por lo que puede dejar de funcionar si Samsung lo cambia.

## Uso

Inicie un descubrimiento en la pestaña Descubrimiento: cada rastreador se convierte en un dispositivo con dos funciones, su **batería** (%) y su **ubicación** (`latitud,longitud`). Añádalos a sus paneles y escenas. La conexión pasa por la nube de Samsung (no existe modo local).

## Escenas y paneles

- Disparadores: **Rastreador movido** (nueva ubicación a 50 m o más de la anterior; variables: nombre, latitud, longitud, distancia) y **Batería del rastreador baja** (variables: nombre, batería). Ambos se pueden filtrar por rastreador.
- Acciones: **Actualizar los rastreadores** (salida: cantidad) y **Localizar un rastreador** (salidas: encontrada, latitud, longitud, batería). Estas acciones nunca activan los disparadores.
- Widget **Rastreadores**: batería de cada rastreador, última ubicación y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-smartthings-find/issues).
