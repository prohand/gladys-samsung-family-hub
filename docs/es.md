# Samsung Family Hub

Vea el interior de su frigorífico Samsung Family Hub desde Gladys: las fotos de sus cámaras interiores aparecen como cámaras de Gladys, en sus paneles y en sus escenas. Todo se queda en su red local: la integración lee el frigorífico directamente, sin la nube de Samsung ni cuenta Samsung.

## Requisitos

- Un frigorífico Samsung Family Hub con cámaras interiores, conectado a la misma red que Gladys.
- Una dirección IP fija para el frigorífico: resérvela en su router (reserva DHCP) para que la dirección no cambie.

El frigorífico toma fotos nuevas al cerrar su puerta; no se puede forzar una foto nueva. Por eso una foto puede tener varias horas, es normal.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Samsung Family Hub** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** de la integración:

- **Dirección IP del frigorífico**: la dirección de la nevera en su red, por ejemplo `192.168.1.50`. La encontrará en la lista de dispositivos de su router o en los ajustes Wi-Fi de la pantalla de la nevera.
- **Intervalo de actualización (s)**: cada cuántos segundos Gladys lee las fotos, de 60 a 3600 (300 por defecto).

Guarde y haga clic en **Probar la conexión**: el mensaje indica cuántas cámaras interiores han respondido. El estado de la conexión también se muestra en la parte superior de la pantalla.

## Uso

Abra la pestaña **Descubrir** y añada las cámaras: una cámara de Gladys por cada cámara interior de la nevera (normalmente tres, una por nivel de estante). Cada cámara muestra la última foto, que Gladys actualiza en cuanto la nevera toma una nueva. Añádalas a un panel con el widget **Cámara** estándar, o envíe una foto con la acción de escena **Enviar una imagen de cámara**.

## Escenas y paneles

**Disparadores de escena**

- **Nueva foto de la nevera**: una cámara interior ha tomado una foto nueva (normalmente tras cerrar la puerta). Puede limitarlo a una cámara; la escena recibe el número de la cámara.
- **Nevera inaccesible**: el frigorífico ha dejado de responder en la red (con el motivo).
- **Nevera accesible de nuevo**: el frigorífico vuelve a responder (con el número de cámaras).

**Acción de escena**

- **Actualizar las fotos de la nevera**: lee enseguida todas las cámaras y actualiza las cámaras de Gladys. Devuelve el número de cámaras y de fotos nuevas. Útil antes de enviar una foto, por ejemplo al salir del supermercado.

**Widget de panel**

- **Interior de la nevera**: la última foto de una cámara interior (la primera, o la elegida en los ajustes del widget), la conexión de la nevera, cuándo llegó la última foto nueva y un botón **Actualizar**.

## Solución de problemas

- **La nevera no responde**: compruebe la dirección IP, que la nevera esté encendida y conectada al Wi-Fi, y que Gladys pueda llegar a su red. La integración lee la nevera por el puerto 17654.
- **Sin foto**: abra y cierre la puerta de la nevera y luego haga clic en **Actualizar**.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/prohand/gladys-samsung-family-hub/issues).
