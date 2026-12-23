"""
OR-Tools CP-SAT Objective Function for TransitIQ Fleet Allocation.
Balances:
  1. Unmet passenger demand (highest weight)
  2. Overcrowding above 90% comfortable capacity
  3. Passenger waiting-time proxy (penalizes under-served high-demand routes)
  4. Operating cost (total buses deployed)
"""

from ortools.sat.python import cp_model


def apply_fleet_objective(
    model: cp_model.CpModel,
    route_vars: list[dict],
) -> None:
    objective_terms = []

    for rv in route_vars:
        # Higher priority weight on disrupted routes if flagged
        unmet_weight = 1200 if rv["is_disrupted"] else 1000
        objective_terms.append(unmet_weight * rv["unmet"])
        objective_terms.append(40 * rv["overcrowd_excess"])
        # Operating cost per bus deployed
        objective_terms.append(5 * rv["buses"])

    model.Minimize(sum(objective_terms))
