from gpiozero import Motor, Device
from gpiozero.pins.lgpio import LGPIOFactory

# Raspberry Pi 5 GPIO backend
Device.pin_factory = LGPIOFactory(chip=4)

# Left motors
left_motor = Motor(
    forward=17,
    backward=18
)

# Right motors
right_motor = Motor(
    forward=22,
    backward=23
)


def forward():
    left_motor.forward()
    right_motor.forward()


def backward():
    left_motor.backward()
    right_motor.backward()


def left():
    left_motor.backward()
    right_motor.forward()


def right():
    left_motor.forward()
    right_motor.backward()


def stop():
    left_motor.stop()
    right_motor.stop()
