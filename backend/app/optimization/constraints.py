"""
OR-Tools CP-SAT Constraints for TransitIQ Fleet Allocation.
"""

from ortools.sat.python import cp_model


def apply_fleet_constraints(
    model: cp_model.CpModel,
    route_vars: list[dict],
    fleet_size: int,
    min_buses_per_route: int,
    max_buses_per_route: int,
) -> list[str]:
    """
    Applies fleet availability, route min/max bounds, capacity, and
    unmet-demand accounting constraints. Returns any feasibility warnings
    when minimum service bounds had to be relaxed.
    """
    warnings: list[str] = []
    num_routes = len(route_vars)

    if num_routes == 0:
        return ["No routes available for optimization."]

    # Total fleet availability constraint
    model.Add(sum(rv["buses"] for rv in route_vars) <= fleet_size)

    # Check whether minimum service requirement is feasible
    enforce_min = (min_buses_per_route * num_routes) <= fleet_size
    if not enforce_min:
        warnings.append(
            f"Requested minimum {min_buses_per_route} buses/route across {num_routes} routes "
            f"({min_buses_per_route * num_routes} buses) exceeds available fleet ({fleet_size}). "
            "Minimum per-route constraint was relaxed to 0 to keep the model feasible."
        )

    for rv in route_vars:
        if enforce_min:
            model.Add(rv["buses"] >= min_buses_per_route)
        model.Add(rv["buses"] <= max_buses_per_route)

        # Capacity constraint: served passengers cannot exceed trips * bus_capacity
        model.Add(rv["served"] <= rv["buses"] * rv["capacity_per_bus"])
        model.Add(rv["served"] <= rv["demand"])
        model.Add(rv["unmet"] == rv["demand"] - rv["served"])

        # Overcrowding excess above 90% comfortable load
        comfort_cap = int(round(0.9 * rv["capacity_per_bus"]))
        model.Add(rv["overcrowd_excess"] >= rv["served"] - rv["buses"] * comfort_cap)
        model.Add(rv["overcrowd_excess"] >= 0)

    return warnings
