from gpiozero import DistanceSensor


sensor = DistanceSensor(
    echo=25,
    trigger=24,
    max_distance=2
)


def get_distance_cm():
    """
    Return the current ultrasonic distance in centimeters.
    """

    return sensor.distance * 100


def close():
    """
    Release the ultrasonic sensor.
    """

    sensor.close()
