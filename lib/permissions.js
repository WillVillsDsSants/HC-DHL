import { ROLES } from "./sheetsSchema";

export function can(role, action) {
  const roleDef = ROLES[role] || ROLES.viewer;
  return Boolean(roleDef[action]);
}

export function requireRole(session, action) {
  const role = session?.user?.role;
  if (!role || !can(role, action)) {
    const err = new Error("Permissão negada para esta ação.");
    err.code = "FORBIDDEN";
    throw err;
  }
  return role;
}
