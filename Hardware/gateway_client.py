import asyncio
import json
import websockets

from motor_controller import (
    forward,
    backward,
    left,
    right,
    stop
)


SERVER_URL = "wss://bidbots.onrender.com/ws/gateway"


# ============================================================
# SEND FROM PI → RENDER
# ============================================================

async def send_telemetry(websocket):

    while True:

        message = {
            "type": "status",
            "status": "ready"
        }

        await websocket.send(
            json.dumps(message)
        )

        print(
            "PI → Render:",
            message
        )

        await asyncio.sleep(5)


# ============================================================
# RECEIVE FROM RENDER → PI
# ============================================================

async def receive_commands(websocket):

    while True:

        raw_message = await websocket.recv()

        print(
            "Render → PI:",
            raw_message
        )

        try:

            message = json.loads(raw_message)

        except json.JSONDecodeError:

            print(
                "Invalid JSON received:",
                raw_message
            )

            continue

        message_type = message.get("type")

        # ---------------------------------------------
        # COMMAND
        # ---------------------------------------------

        if message_type == "command":

            command = message.get("command")

            print(
                "COMMAND:",
                command
            )

            if command == "F":

                forward()

            elif command == "B":

                backward()

            elif command == "L":

                left()

            elif command == "R":

                right()

            elif command == "S":

                stop()

            else:

                print(
                    "Unknown command:",
                    command
                )


# ============================================================
# MAIN CONNECTION
# ============================================================

async def rover_connection():

    print(
        "Connecting to BidBots..."
    )

    async with websockets.connect(
        SERVER_URL,
        ping_interval=20,
        ping_timeout=20
    ) as websocket:

        print("==============================")
        print("CONNECTED TO BIDBOTS")
        print("==============================")

        # ---------------------------------------------
        # Register as rover
        # ---------------------------------------------

        registration = {
            "type": "register",
            "device": "rover",
            "id": "rover-01"
        }

        await websocket.send(
            json.dumps(registration)
        )

        print(
            "PI → Render:",
            registration
        )

        # ---------------------------------------------
        # Run SEND and RECEIVE simultaneously
        # ---------------------------------------------

        await asyncio.gather(
            send_telemetry(websocket),
            receive_commands(websocket)
        )


# ============================================================
# AUTOMATIC RECONNECT
# ============================================================

async def main():

    while True:

        try:

            await rover_connection()

        except websockets.exceptions.ConnectionClosed as exc:

            print(
                "WebSocket closed:",
                exc.code,
                exc.reason
            )

            stop()

        except Exception as exc:

            print(
                "Connection error:",
                type(exc).__name__,
                exc
            )

            stop()

        print(
            "Reconnecting in 3 seconds..."
        )

        await asyncio.sleep(3)


try:

    asyncio.run(main())

except KeyboardInterrupt:

    print(
        "\nRover stopped."
    )

    stop()
