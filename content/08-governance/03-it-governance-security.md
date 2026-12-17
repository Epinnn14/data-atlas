---
title: IT governance and information security
level: intermediate
minutes: 35
summary: IT governance and the frameworks organisations use (COBIT, ITIL, ISO 27001), the confidentiality, integrity and availability of information, access control with roles and least privilege, segregation of duties, backups and incident response.
---

## IT governance

**IT governance** makes sure IT spending and systems serve the organisation's goals, with risks under control. It answers questions such as: which projects get funded, who approves a change to the till system, how do we know the ERP will be available on payday, what happens if a supplier fails?

Organisations rarely invent this themselves. They adapt frameworks:

- **COBIT** (from ISACA): a framework of governance and management objectives for enterprise IT, used by auditors and boards to check that IT is controlled.
- **ITIL**: practices for running IT services day to day: incident management, problem management, change management, the service desk.
- **ISO/IEC 27001**: the international standard for an information security management system; organisations can be certified against it.

Information systems graduates often work exactly here: as IT auditors, governance analysts or service managers.

## Information security: three properties

Security protects three properties of information, the **CIA triad**:

- **Confidentiality**: only authorised people can read it (customer phone numbers, salaries).
- **Integrity**: it is not changed without authorisation, and changes are traceable (prices, payments, the warehouse tables).
- **Availability**: it is there when needed (the till on a Saturday morning).

Every control serves one or more of them, and they trade off: more protection can mean less availability.

## Access control

People get access through **roles**, not one by one: permissions are granted to a role ("analyst"), and people are given roles. When someone changes jobs, you change their role instead of hunting down dozens of permissions. This is **role-based access control** (RBAC).

<!-- viz: rbac-matrix -->

Three principles shape the roles:

- **Least privilege**: each role gets only what its work needs, and access is **denied by default**.
- **Segregation of duties**: no single person controls a whole sensitive process. The person who creates a supplier should not also approve payments to it.
- **Regular review**: access is re-checked periodically, and removed when people leave. Former employees with working accounts are among the most common findings in audits.

Databases implement this with `GRANT` and `REVOKE` on tables, views and even columns; a common pattern gives analysts a view without the personal columns instead of the table itself.

## When things go wrong

- **Backups**, following the 3-2-1 rule: three copies, on two kinds of storage, one off-site. A backup that has never been restored in a test is a hope, not a backup.
- **Incident response**: a plan for detecting, containing and recovering from an incident, including who decides and who informs the people affected (and the authority, for personal data, within 3 × 24 hours under UU PDP).
- **Logging and monitoring**: records of who accessed what, kept safe from tampering, so incidents can be found and investigated.

<!-- exercise: rbac-check | Role-based access, denied by default -->
Write `can(user, permission, user_roles, role_permissions)` that returns `True` only if one of the user's roles grants the permission. `user_roles` maps users to lists of roles; `role_permissions` maps roles to lists of permissions. Unknown users and unknown roles have no permissions (deny by default).

~~~python starter
def can(user, permission, user_roles, role_permissions):
    return True

print(can("ana", "read:orders", {"ana": ["analyst"]}, {"analyst": ["read:orders"]}))
~~~

~~~python solution
def can(user, permission, user_roles, role_permissions):
    for role in user_roles.get(user, []):
        if permission in role_permissions.get(role, []):
            return True
    return False

print(can("ana", "read:orders", {"ana": ["analyst"]}, {"analyst": ["read:orders"]}))
~~~

~~~python tests
ROLES = {"ana": ["analyst"], "budi": ["barista"], "eko": ["analyst", "engineer"], "dewi": ["intern"]}
PERMS = {
    "analyst": ["read:orders", "read:products"],
    "barista": ["read:own_store_orders"],
    "engineer": ["write:warehouse"],
}

def test_granted():
    """a role's permission is granted"""
    assert can("ana", "read:orders", ROLES, PERMS) is True

def test_not_granted():
    """a permission no role grants is denied"""
    assert can("budi", "read:orders", ROLES, PERMS) is False

def test_several_roles():
    """any of the user's roles can grant it"""
    assert can("eko", "write:warehouse", ROLES, PERMS) is True

def test_default_deny():
    """unknown users and roles without permissions are denied"""
    assert can("zahra", "read:orders", ROLES, PERMS) is False
    assert can("dewi", "read:orders", ROLES, PERMS) is False
~~~

<!-- hint: Loop over `user_roles.get(user, [])`, and look each role up with `role_permissions.get(role, [])`. -->
<!-- hint: Return False at the end: deny unless something explicitly allows it. -->
<!-- /exercise -->

<!-- quiz -->
1. Prices in the till were changed without authorisation. Which property of information was violated?
   - [ ] Confidentiality
   - [x] Integrity
   - [ ] Availability
   > Integrity means data is not changed without authorisation.
2. Why grant permissions to roles rather than to individual people?
   - [x] Access stays consistent and is easy to change when people join, move or leave
   - [ ] Databases cannot grant permissions to people
   - [ ] Roles give more access
   > RBAC makes access manageable and reviewable.
3. One employee can both add a new supplier and approve payments to it. Which principle is missing?
   - [ ] Least privilege
   - [x] Segregation of duties
   - [ ] Availability
   > Splitting sensitive steps between people prevents fraud by a single person.
4. Which framework is about running IT services day to day, such as incident and change management?
   - [ ] COBIT
   - [x] ITIL
   - [ ] UU PDP
   > COBIT is about governance and control objectives; ISO 27001 about security management.
<!-- /quiz -->
