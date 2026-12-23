"""
TransitIQ — NetworkX Route Network Graph
------------------------------------------------------------
Builds an undirected weighted graph from SQLite routes & stops:
  - Nodes: Stop IDs with stop_name, latitude, longitude
  - Edges: Consecutive route_stops pairs with route_id, route_number,
           estimated segment distance_km, and travel_time_minutes
Supports connectivity analysis and safe handling of disconnected routes.
"""

import networkx as nx
from sqlalchemy.orm import Session, joinedload

from app.models.route import Route, RouteStop
from app.models.stop import Stop


def build_route_graph(db: Session) -> nx.Graph:
    graph = nx.Graph()

    stops = db.query(Stop).all()
    for s in stops:
        graph.add_node(
            s.id,
            stop_name=s.stop_name,
            latitude=s.latitude,
            longitude=s.longitude,
        )

    routes = (
        db.query(Route)
        .options(joinedload(Route.route_stops).joinedload(RouteStop.stop))
        .all()
    )

    for route in routes:
        ordered = sorted(route.route_stops, key=lambda rs: rs.stop_order)
        if len(ordered) < 2:
            continue
        segment_count = len(ordered) - 1
        seg_dist = round(route.distance_km / segment_count, 2)
        seg_time = round(route.travel_time_minutes / segment_count, 2)

        for i in range(segment_count):
            u = ordered[i].stop_id
            v = ordered[i + 1].stop_id
            graph.add_edge(
                u,
                v,
                route_id=route.id,
                route_number=route.route_number,
                distance_km=seg_dist,
                travel_time_minutes=seg_time,
            )

    return graph


def analyze_network_connectivity(graph: nx.Graph) -> dict:
    num_nodes = graph.number_of_nodes()
    num_edges = graph.number_of_edges()

    if num_nodes == 0:
        return {
            "num_stops": 0,
            "num_connections": 0,
            "is_connected": False,
            "connected_components": 0,
            "isolated_stops": [],
        }

    components = list(nx.connected_components(graph))
    isolated = [
        graph.nodes[n].get("stop_name", str(n))
        for n in nx.isolates(graph)
    ]

    return {
        "num_stops": num_nodes,
        "num_connections": num_edges,
        "is_connected": nx.is_connected(graph) if num_nodes > 0 else False,
        "connected_components": len(components),
        "isolated_stops": isolated,
    }
