
from dependency_engine import build_dependency_graph, analyze_impact


sample_analysis = {
    "confirmed": [
        {
            "item": "The application must support user authentication.",
            "source_quote": "The application must support user authentication.",
            "risk": "high"
        },
        {
            "item": "The system must support user role permissions.",
            "source_quote": "The system must support user role permissions.",
            "risk": "med"
        },
        {
            "item": "The application must use MySQL database.",
            "source_quote": "The application must use MySQL database.",
            "risk": "high"
        }
    ],
    "unclear": [],
    "missing": [
        {
            "field": "Database backup strategy",
            "risk": "high"
        }
    ]
}


def test_dependency_graph():
    graph = build_dependency_graph(sample_analysis)

    assert graph["requirement_count"] == 4
    assert len(graph["nodes"]) == 4

    print("PASS: Dependency graph generated.")
    print("Requirements:", graph["requirement_count"])
    print("Dependencies:", graph["dependency_count"])

    assert graph["dependency_count"] >= 1

    print("PASS: Dependency relationships detected.")

    return graph


def test_impact_analysis(graph):
    first_node = graph["nodes"][0]

    result = analyze_impact(
        sample_analysis,
        first_node["id"],
        "unclear"
    )

    assert result["success"] is True
    assert result["simulation_only"] is True
    assert result["changed_requirement"]["new_status"] == "unclear"

    print("PASS: Requirement status simulation works.")
    print("Changed requirement:", result["changed_requirement"]["label"])
    print("Affected requirements:", len(result["affected_requirements"]))


def test_risk_summary(graph):
    first_node = graph["nodes"][0]

    result = analyze_impact(
        sample_analysis,
        first_node["id"],
        "missing"
    )

    assert result["risk_summary"]["high"] >= 1

    print("PASS: Risk summary calculated.")
    print("Risk summary:", result["risk_summary"])


if __name__ == "__main__":
    graph = test_dependency_graph()
    test_impact_analysis(graph)
    test_risk_summary(graph)

    print("\nALL DEPENDENCY ENGINE TESTS PASSED.")



def test_food_delivery_dependencies():
    food_delivery_analysis = {
        "confirmed": [
            {"item": "Students can browse food items", "source_quote": "Students can browse food items."},
            {"item": "Students can add items to a cart", "source_quote": "Students can add items to a cart."},
            {"item": "Students can place orders online", "source_quote": "Students can place orders online."},
            {"item": "The system should support online payments", "source_quote": "The system should support online payments."},
            {"item": "Students should receive order confirmation notifications", "source_quote": "Students should receive order confirmation notifications."},
            {"item": "Admins can manage food items and orders", "source_quote": "Admins can manage food items and orders."}
        ],
        "unclear": [],
        "missing": [
            {"field": "Project deadline and timeline", "risk": "high"},
            {"field": "Budget and cost constraints", "risk": "high"}
        ]
    }

    graph = build_dependency_graph(food_delivery_analysis)
    assert graph["dependency_count"] >= 4

    deadline = next(
        node for node in graph["nodes"]
        if node["label"] == "Project deadline and timeline"
    )
    result = analyze_impact(food_delivery_analysis, deadline["id"], "confirmed")

    assert result["changed_requirement"]["new_status"] == "confirmed"
    assert result["risk_summary"]["high"] == 1
    assert result["simulation_only"] is True

    print("PASS: Food-delivery relationships and risk simulation.")
