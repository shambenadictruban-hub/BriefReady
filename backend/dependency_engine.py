
import re
import hashlib


def _normalise(text):
    """Convert text into a consistent format for matching."""
    value = re.sub(r"\s+", " ", str(text or "").lower()).strip()

    # Normalize common wording variations.
    value = re.sub(r"\blog[\s-]+in\b", "login", value)
    value = re.sub(r"\bsign[\s-]+in\b", "signin", value)
    value = re.sub(r"\brole[\s-]+based\b", "role based", value)

    return value


def _make_id(category, text, index):
    """Create a stable ID for a requirement."""
    content = f"{category}:{_normalise(text)}:{index}"
    return hashlib.sha1(content.encode("utf-8")).hexdigest()[:12]


def _get_requirements(analysis):
    """Collect requirements from the existing BriefReady analysis."""
    requirements = []

    for category in ("confirmed", "unclear", "missing"):
        items = analysis.get(category, [])

        for index, item in enumerate(items):
            if category == "missing":
                text = item.get("field", "")
                evidence = ""
                status = "missing"
            else:
                text = item.get("item", "")
                evidence = item.get("source_quote", "")
                status = (
                    "confirmed"
                    if category == "confirmed"
                    else item.get("status", "unclear")
                )

            if not text:
                continue

            requirements.append({
                "id": _make_id(category, text, index),
                "text": text,
                "evidence": evidence,
                "category": category,
                "status": status,
                "risk": item.get("risk", "med")
            })

    return requirements


def _relationship_reason(first, second):
    """Return an explainable dependency reason when a rule matches."""
    first_text = _normalise(first["text"])
    second_text = _normalise(second["text"])

    rules = [
        (
            ("authentication", "login", "signin", "registration", "register", "user account"),
            ("user role", "role based", "permission", "access control", "admin access"),
            "Role-based permissions depend on user registration and authentication."
        ),
        (
            ("database", "mysql", "postgresql", "mongodb", "sqlite", "data storage"),
            ("data retention", "database backup", "backup and recovery", "restore", "migration"),
            "Backup, recovery, and data-retention requirements depend on the database choice."
        ),
        (
            ("payment", "payment gateway", "online payment", "checkout"),
            ("payment confirmation", "refund", "transaction", "order payment"),
            "Transaction and refund requirements depend on the payment system."
        ),
        (
            ("email verification", "email confirmation", "registration"),
            ("registration confirmation", "account activation", "verify account"),
            "Account activation depends on the registration and verification process."
        ),
        (
            ("deployment", "hosting", "server", "cloud platform"),
            ("availability", "scalability", "server monitoring", "uptime"),
            "Availability and operational monitoring depend on the deployment environment."
        ),
        (
            ("browse food", "browse items", "product catalog", "food catalog", "menu", "search food"),
            ("shopping cart", "add items to cart", "cart"),
            "A shopping cart depends on the product or food catalog that students browse."
        ),
        (
            ("shopping cart", "add items to cart", "cart"),
            ("place orders", "order placement", "checkout", "submit order"),
            "Order placement depends on the items selected in the shopping cart."
        ),
        (
            ("place orders", "order placement", "checkout", "submit order"),
            ("online payment", "payment processing", "payment gateway", "support online payments"),
            "Online payment processing is part of completing an order."
        ),
        (
            ("place orders", "order placement", "submit order"),
            ("order confirmation", "confirmation notification", "order notification", "notify students"),
            "Order confirmation notifications depend on a successfully placed order."
        ),
        (
            ("admin", "manage food items", "manage products", "catalog management"),
            ("food items", "product catalog", "menu", "inventory"),
            "Administrative item management depends on the food or product catalog."
        )
    ]

    for first_terms, second_terms, reason in rules:
        first_match = any(term in first_text for term in first_terms)
        second_match = any(term in second_text for term in second_terms)

        # Dependencies are directional in the rule definition, but the
        # requirements may appear in either order in the extracted list.
        reverse_first_match = any(term in second_text for term in first_terms)
        reverse_second_match = any(term in first_text for term in second_terms)

        if (first_match and second_match) or (reverse_first_match and reverse_second_match):
            return reason

    return None


def build_dependency_graph(analysis):
    """Build a graph from extracted requirements and explainable rules."""
    requirements = _get_requirements(analysis)

    nodes = []
    edges = []

    for requirement in requirements:
        nodes.append({
            "id": requirement["id"],
            "label": requirement["text"],
            "category": requirement["category"],
            "status": requirement["status"],
            "risk": requirement["risk"]
        })

    for index, first in enumerate(requirements):
        for second in requirements[index + 1:]:
            reason = _relationship_reason(first, second)

            if reason:
                edges.append({
                    "source": first["id"],
                    "target": second["id"],
                    "reason": reason
                })

    return {
        "nodes": nodes,
        "edges": edges,
        "requirement_count": len(nodes),
        "dependency_count": len(edges)
    }


def analyze_impact(analysis, changed_requirement_id, new_status):
    """Simulate a status change and identify directly affected requirements."""
    allowed_statuses = {"confirmed", "unclear", "missing"}

    if new_status not in allowed_statuses:
        raise ValueError("Invalid status. Use confirmed, unclear, or missing.")

    graph = build_dependency_graph(analysis)

    node_ids = {node["id"] for node in graph["nodes"]}

    if changed_requirement_id not in node_ids:
        raise ValueError("Requirement ID was not found.")

    changed_node = next(
        node for node in graph["nodes"]
        if node["id"] == changed_requirement_id
    )

    affected = []

    for edge in graph["edges"]:
        if edge["source"] == changed_requirement_id:
            affected_id = edge["target"]
        elif edge["target"] == changed_requirement_id:
            affected_id = edge["source"]
        else:
            continue

        affected_node = next(
            node for node in graph["nodes"]
            if node["id"] == affected_id
        )

        affected.append({
            "id": affected_node["id"],
            "label": affected_node["label"],
            "reason": edge["reason"]
        })

    simulated_nodes = []

    for node in graph["nodes"]:
        updated_node = dict(node)

        if node["id"] == changed_requirement_id:
            updated_node["status"] = new_status

        simulated_nodes.append(updated_node)

    risk_counts = {"high": 0, "med": 0, "low": 0}

    for node in simulated_nodes:
        risk = node["risk"]
        if risk in risk_counts and node["status"] == "missing":
            risk_counts[risk] += 1

    return {
        "success": True,
        "simulation_only": True,
        "changed_requirement": {
            "id": changed_node["id"],
            "label": changed_node["label"],
            "old_status": changed_node["status"],
            "new_status": new_status
        },
        "affected_requirements": affected,
        "risk_summary": risk_counts,
        "graph": {
            "nodes": simulated_nodes,
            "edges": graph["edges"]
        }
    }
