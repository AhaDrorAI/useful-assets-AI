"""Check a known linear response and a negative control on synthetic data."""

import json
from fractions import Fraction


TIMES = (0, 1, 2, 3, 4)
SIGNAL = (3, 5, 7, 9, 11)
CONTROL = (4, 4, 4, 4, 4)


def fitted_slope(xs, ys):
    """Return the exact least-squares slope for these integer inputs."""
    count = len(xs)
    numerator = count * sum(x * y for x, y in zip(xs, ys)) - sum(xs) * sum(ys)
    denominator = count * sum(x * x for x in xs) - sum(xs) ** 2
    return Fraction(numerator, denominator)


def check_slope(name, series, expected):
    measured = fitted_slope(TIMES, series)
    end_to_end = Fraction(series[-1] - series[0], TIMES[-1] - TIMES[0])
    return {
        "series": name,
        "expected_slope": str(expected),
        "fitted_slope": str(measured),
        "end_to_end_slope": str(end_to_end),
        "passed": measured == end_to_end == expected,
    }


def main():
    checks = [
        check_slope("known signal", SIGNAL, 2),
        check_slope("negative control", CONTROL, 0),
    ]
    print(json.dumps(checks, indent=2))
    return 0 if all(check["passed"] for check in checks) else 1


if __name__ == "__main__":
    raise SystemExit(main())
