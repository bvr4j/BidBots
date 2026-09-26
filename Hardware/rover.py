from gpiozero import Motor, DistanceSensor
from time import sleep


# =========================
# MOTOR SETUP
# =========================

# Left motor
left_motor = Motor(
    forward=17,
    backward=18
)

# Right motor
right_motor = Motor(
    forward=22,
    backward=23
)


# =========================
# ULTRASONIC SENSOR
# =========================

sensor = DistanceSensor(
    echo=25,
    trigger=24,
    max_distance=2
)


# =========================
# SETTINGS
# =========================

OBSTACLE_DISTANCE = 0.30   # 30 cm
REVERSE_TIME = 0.4
TURN_TIME = 0.6


# =========================
# MOTOR FUNCTIONS
# =========================

def forward():
    left_motor.forward()
    right_motor.forward()


def backward():
    left_motor.backward()
    right_motor.backward()


def stop():
    left_motor.stop()
    right_motor.stop()


def turn_left():
    left_motor.backward()
    right_motor.forward()


def turn_right():
    left_motor.forward()
    right_motor.backward()


# =========================
# MAIN ROVER LOOP
# =========================

print("Obstacle Avoiding Rover Started")

try:

    while True:

        distance = sensor.distance

        print("Distance: {:.2f} m".format(distance))

        # -------------------------
        # NO OBSTACLE
        # -------------------------

        if distance > OBSTACLE_DISTANCE:

            forward()

        # -------------------------
        # OBSTACLE DETECTED
        # -------------------------

        else:

            print("Obstacle detected!")

            stop()
            sleep(0.2)

            # Move backward
            print("Reversing...")
            backward()
            sleep(REVERSE_TIME)

            stop()
            sleep(0.2)

            # Turn
            print("Turning...")
            turn_right()
            sleep(TURN_TIME)

            stop()
            sleep(0.2)

        sleep(0.05)


# =========================
# STOP ON CTRL+C
# =========================

except KeyboardInterrupt:

    print("\nStopping rover...")

    stop()
