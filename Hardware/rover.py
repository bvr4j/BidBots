import time

from motor_controller import (
    forward,
    backward,
    left,
    right,
    stop,
)

from ultrasonic import (
    get_distance_cm,
    close as close_ultrasonic,
)


# =========================
# SETTINGS
# =========================

OBSTACLE_DISTANCE_CM = 30.0

REVERSE_TIME = 0.4
TURN_TIME = 0.6

CHECK_INTERVAL = 0.1


# =========================
# AUTONOMOUS ROVER
# =========================

def run_autonomous_rover():

    print("==============================")
    print("AUTONOMOUS ROVER STARTED")
    print("==============================")

    try:

        while True:

            distance_cm = get_distance_cm()

            print(
                f"Distance: {distance_cm:.1f} cm"
            )

            # -------------------------
            # NO OBSTACLE
            # -------------------------

            if distance_cm > OBSTACLE_DISTANCE_CM:

                forward()

            # -------------------------
            # OBSTACLE DETECTED
            # -------------------------

            else:

                print(
                    f"Obstacle detected at "
                    f"{distance_cm:.1f} cm"
                )

                # Stop first
                stop()

                time.sleep(0.1)

                # Reverse
                backward()

                time.sleep(REVERSE_TIME)

                # Stop before turning
                stop()

                time.sleep(0.1)

                # Turn
                right()

                time.sleep(TURN_TIME)

                # Stop after turning
                stop()

            time.sleep(CHECK_INTERVAL)

    except KeyboardInterrupt:

        print("\nAutonomous rover stopped.")

    finally:

        stop()
        close_ultrasonic()

        print("Motors stopped.")
        print("Ultrasonic sensor released.")


if __name__ == "__main__":
    run_autonomous_rover()
