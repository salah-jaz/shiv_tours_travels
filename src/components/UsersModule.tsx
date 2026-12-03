import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LayoutGrid,
  LogIn,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";

import { PackageFormSection, PackageFormSummary, SunlitHeroBanner } from "@/components/PackageThemePrimitives";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_ADMIN_USER,
  getUserInitials,
  isLeadAssignedToUser,
  nextUserId,
  normalizeUserAllowedModules,
  type DeskUser,
  type DeskUserRole,
  type DeskUserStatus,
} from "@/lib/auth-users";
import {
  ASSIGNABLE_DESK_MODULES,
  MODULE_PRESETS,
  type Section,
} from "@/lib/desk-modules";
import type { Lead } from "@/lib/travel-data";

type UsersModuleProps = {
  users: DeskUser[];
  currentUser: DeskUser;
  leads: Lead[];
  query: string;
  onQueryChange: (value: string) => void;
  onCreateUsers: (newUsers: DeskUser[]) => void;
  onUpdateUser: (updatedUser: DeskUser) => void;
  onDeleteUser: (user: DeskUser) => void;
  onLoginAsUser: (user: DeskUser) => void;
  onNotify: (message: string) => void;
};

type UserFormState = {
  name: string;
  username: string;
  email: string;
  phone: string;
  designation: string;
  password: string;
  role: DeskUserRole;
  status: DeskUserStatus;
  allowedModules: Section[];
};

type BatchRowState = {
  key: string;
  name: string;
  username: string;
  email: string;
  password: string;
  designation: string;
};

const DEFAULT_STAFF_MODULES: Section[] = ["Overview", "Leads", "Quotes", "Customers", "Bookings"];

function createEmptyUserForm(): UserFormState {
  return {
    name: "",
    username: "",
    email: "",
    phone: "",
    designation: "Travel Consultant",
    password: "",
    role: "user",
    status: "Active",
    allowedModules: [...DEFAULT_STAFF_MODULES],
  };
}

function userToFormState(user: DeskUser): UserFormState {
  return {
    name: user.name,
    username: user.username,
    email: user.email,
    phone: user.phone ?? "",
    designation: user.designation ?? "",
    password: user.password,
    role: user.role,
    status: user.status,
    allowedModules: [...user.allowedModules],
  };
}

function createEmptyBatchRow(index: number): BatchRowState {
  return {
    key: `row-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    name: "",
    username: "",
    email: "",
    password: "",
    designation: "Travel Consultant",
  };
}

function slugifyUsername(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "");
}

function todayDateLabel(): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date());
}

const MODULE_GROUPS: ReadonlyArray<{ label: string; group: "Desk" | "Tools" }> = [
  { label: "Sales & Trips", group: "Desk" },
  { label: "Catalog & Finance", group: "Tools" },
];

function ModulePermissionPicker({
  role,
  selectedModules,
  onChange,
}: {
  role: DeskUserRole;
  selectedModules: Section[];
  onChange: (modules: Section[]) => void;
}) {
  const isAdmin = role === "admin";
  const selectedSet = new Set(selectedModules);

  const toggleModule = (section: Section) => {
    if (isAdmin) return;
    if (selectedSet.has(section)) {
      onChange(selectedModules.filter((item) => item !== section));
    } else {
      onChange([...selectedModules, section]);
    }
  };

  return (
    <div className="users-perm-picker">
      {isAdmin ? (
        <div className="users-admin-perm-note">
          <ShieldCheck size={16} />
          <span>
            Administrators automatically have full access to every workspace module including{" "}
            <strong>Users &amp; Access</strong>.
          </span>
        </div>
      ) : (
        <>
          <div className="users-preset-row" role="group" aria-label="Module permission presets">
            {MODULE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="followup-preset-btn"
                onClick={() => onChange([...preset.modules])}
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              className="followup-preset-btn"
              onClick={() => onChange([])}
            >
              Clear
            </button>
          </div>

          <div className="users-perm-groups">
            {MODULE_GROUPS.map((grp) => {
              const items = ASSIGNABLE_DESK_MODULES.filter((mod) => mod.group === grp.group);
              return (
                <div key={grp.group} className="users-perm-group">
                  <span className="users-perm-group-title">{grp.label}</span>
                  <div className="users-perm-grid">
                    {items.map((mod) => {
                      const checked = selectedSet.has(mod.section);
                      return (
                        <label
                          key={mod.section}
                          className="users-perm-item"
                          data-checked={checked}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleModule(mod.section)}
                          />
                          <div className="users-perm-item-copy">
                            <strong>{mod.shortLabel}</strong>
                            <span>{mod.section}</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export function UsersModule({
  users,
  currentUser,
  leads,
  query,
  onQueryChange,
  onCreateUsers,
  onUpdateUser,
  onDeleteUser,
  onLoginAsUser,
  onNotify,
}: UsersModuleProps) {
  const [roleFilter, setRoleFilter] = useState<"All" | DeskUserRole>("All");
  const [statusFilter, setStatusFilter] = useState<"All" | DeskUserStatus>("All");

  const [mode, setMode] = useState<"list" | "single" | "batch">("list");
  const [editingUser, setEditingUser] = useState<DeskUser | null>(null);
  const [form, setForm] = useState<UserFormState>(createEmptyUserForm);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const [usernameEditedManually, setUsernameEditedManually] = useState(false);

  const [batchRows, setBatchRows] = useState<BatchRowState[]>(() => [
    createEmptyBatchRow(1),
    createEmptyBatchRow(2),
  ]);
  const [batchModules, setBatchModules] = useState<Section[]>([...DEFAULT_STAFF_MODULES]);
  const [batchError, setBatchError] = useState("");

  const [moduleModalUser, setModuleModalUser] = useState<DeskUser | null>(null);
  const [moduleModalSelection, setModuleModalSelection] = useState<Section[]>([]);

  const assignedCountsByUserId = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const user of users) {
      counts[user.id] = leads.filter((lead) => isLeadAssignedToUser(lead, user)).length;
    }
    return counts;
  }, [leads, users]);

  const stats = useMemo(() => {
    const activeStaff = users.filter((u) => u.role === "user" && u.status === "Active").length;
    const inactiveCount = users.filter((u) => u.status === "Inactive").length;
    const adminCount = users.filter((u) => u.role === "admin").length;
    const assignedLeadCount = leads.filter((lead) => Boolean(lead.assignedTo?.trim() || lead.assignedUserId)).length;
    return {
      total: users.length,
      activeStaff,
      inactiveCount,
      adminCount,
      assignedLeadCount,
    };
  }, [leads, users]);

  const filteredUsers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return users.filter((user) => {
      if (roleFilter !== "All" && user.role !== roleFilter) return false;
      if (statusFilter !== "All" && user.status !== statusFilter) return false;
      if (!normalized) return true;
      return `${user.id} ${user.name} ${user.username} ${user.email} ${user.phone ?? ""} ${user.designation ?? ""} ${user.allowedModules.join(" ")}`
        .toLowerCase()
        .includes(normalized);
    });
  }, [query, roleFilter, statusFilter, users]);

  const openCreateSingle = () => {
    setEditingUser(null);
    setForm(createEmptyUserForm());
    setUsernameEditedManually(false);
    setShowPassword(false);
    setFormError("");
    setMode("single");
  };

  const openEditSingle = (user: DeskUser) => {
    setEditingUser(user);
    setForm(userToFormState(user));
    setUsernameEditedManually(true);
    setShowPassword(false);
    setFormError("");
    setMode("single");
  };

  const openBatchCreate = () => {
    setBatchRows([createEmptyBatchRow(1), createEmptyBatchRow(2)]);
    setBatchModules([...DEFAULT_STAFF_MODULES]);
    setBatchError("");
    setMode("batch");
  };

  const openModulesModal = (user: DeskUser) => {
    setModuleModalUser(user);
    setModuleModalSelection([...user.allowedModules]);
  };

  const saveSingleUser = (addAnother: boolean) => {
    setFormError("");
    const name = form.name.trim();
    const username = (form.username.trim() || slugifyUsername(name)).toLowerCase();
    const email = form.email.trim().toLowerCase();
    const password = form.password;

    if (!name || !username || !email || !password) {
      setFormError("Name, username, email, and password are required.");
      return;
    }

    const duplicate = users.find(
      (u) =>
        u.id !== editingUser?.id &&
        (u.email.trim().toLowerCase() === email || u.username.trim().toLowerCase() === username),
    );
    if (duplicate) {
      setFormError(`A user with username "${duplicate.username}" or email "${duplicate.email}" already exists.`);
      return;
    }

    const isPrimaryAdmin = editingUser?.id === DEFAULT_ADMIN_USER.id;
    const finalRole: DeskUserRole = isPrimaryAdmin ? "admin" : form.role;
    const finalStatus: DeskUserStatus = isPrimaryAdmin ? "Active" : form.status;
    const finalModules = normalizeUserAllowedModules(finalRole, form.allowedModules);

    if (editingUser) {
      const updated: DeskUser = {
        ...editingUser,
        name,
        username,
        email,
        phone: form.phone.trim(),
        designation: form.designation.trim(),
        password,
        role: finalRole,
        status: finalStatus,
        allowedModules: finalModules,
      };
      onUpdateUser(updated);
      onNotify(`Updated user ${updated.name}`);
      setMode("list");
      setEditingUser(null);
      return;
    }

    const created: DeskUser = {
      id: nextUserId(users),
      name,
      username,
      email,
      phone: form.phone.trim(),
      designation: form.designation.trim() || "Travel Consultant",
      password,
      role: finalRole,
      status: finalStatus,
      allowedModules: finalModules,
      createdAt: todayDateLabel(),
    };

    onCreateUsers([created]);
    onNotify(`Created user ${created.name} (@${created.username})`);

    if (addAnother) {
      setForm({
        ...createEmptyUserForm(),
        allowedModules: [...finalModules],
      });
      setUsernameEditedManually(false);
      setShowPassword(false);
    } else {
      setMode("list");
    }
  };

  const handleSingleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    saveSingleUser(false);
  };

  const handleBatchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBatchError("");

    const nonEmptyRows = batchRows.filter(
      (row) => row.name.trim() || row.username.trim() || row.email.trim() || row.password,
    );
    if (nonEmptyRows.length === 0) {
      setBatchError("Enter details for at least one user.");
      return;
    }

    const existingEmails = new Set(users.map((u) => u.email.trim().toLowerCase()));
    const existingUsernames = new Set(users.map((u) => u.username.trim().toLowerCase()));
    const seenBatchEmails = new Set<string>();
    const seenBatchUsernames = new Set<string>();

    const createdList: DeskUser[] = [];
    let runningUsers = [...users];

    for (let idx = 0; idx < nonEmptyRows.length; idx += 1) {
      const row = nonEmptyRows[idx]!;
      const name = row.name.trim();
      const username = (row.username.trim() || slugifyUsername(name)).toLowerCase();
      const email = row.email.trim().toLowerCase();
      const password = row.password;

      if (!name || !username || !email || !password) {
        setBatchError(`Row ${idx + 1}: Name, username, email, and password are required.`);
        return;
      }
      if (
        existingEmails.has(email) ||
        existingUsernames.has(username) ||
        seenBatchEmails.has(email) ||
        seenBatchUsernames.has(username)
      ) {
        setBatchError(`Row ${idx + 1}: Duplicate email "${email}" or username "${username}".`);
        return;
      }

      seenBatchEmails.add(email);
      seenBatchUsernames.add(username);

      const newUser: DeskUser = {
        id: nextUserId(runningUsers),
        name,
        username,
        email,
        designation: row.designation.trim() || "Travel Consultant",
        password,
        role: "user",
        status: "Active",
        allowedModules: normalizeUserAllowedModules("user", batchModules),
        createdAt: todayDateLabel(),
      };
      runningUsers = [...runningUsers, newUser];
      createdList.push(newUser);
    }

    onCreateUsers(createdList);
    onNotify(`Created ${createdList.length} staff user${createdList.length === 1 ? "" : "s"}`);
    setMode("list");
  };

  if (mode === "single") {
    const isPrimaryAdmin = editingUser?.id === DEFAULT_ADMIN_USER.id;
    return (
      <div className="quotes-workspace packages-workspace">
        <SunlitHeroBanner
          title={editingUser ? `Edit User · ${editingUser.name}` : "Add User"}
          countLabel={editingUser ? editingUser.id : "New Account"}
          ariaLabel="User form header"
          actions={
            <Button type="button" variant="outline" size="sm" onClick={() => setMode("list")}>
              Back to Users
            </Button>
          }
        />

        <div className="module-form-page-card">
          <form className="modal-form-grid lead-adv-form" onSubmit={handleSingleSubmit}>
            <PackageFormSummary
              kicker={editingUser ? `Updating ${editingUser.id}` : "New Team Member"}
              title={form.name.trim() || "Unnamed Team Member"}
              meta={`@${form.username.trim() || "username"} · ${
                form.role === "admin" ? "Administrator" : "Staff User"
              } · ${
                form.role === "admin"
                  ? "All Modules"
                  : `${form.allowedModules.length} module${form.allowedModules.length === 1 ? "" : "s"} enabled`
              }`}
              ariaLabel="User account summary"
              statusText={form.status}
              statusActive={form.status === "Active"}
            />

            {formError && (
              <div className="login-error-alert" role="alert">
                {formError}
              </div>
            )}

            <div className="lead-form-layout">
              <div className="lead-form-col">
                <PackageFormSection
                  step={1}
                  icon={<KeyRound size={13} />}
                  title="Identity & Login Credentials"
                  subtitle="Used to sign in and assign leads"
                >
                  <div className="lead-grid-2">
                    <label className="field-label">
                      Full name
                      <input
                        className="field-control"
                        required
                        value={form.name}
                        onChange={(event) => {
                          const nextName = event.target.value;
                          setForm((curr) => ({
                            ...curr,
                            name: nextName,
                            username: usernameEditedManually
                              ? curr.username
                              : slugifyUsername(nextName),
                          }));
                        }}
                        placeholder="e.g. Karthik Raja"
                      />
                    </label>

                    <label className="field-label">
                      Username
                      <input
                        className="field-control"
                        required
                        value={form.username}
                        onChange={(event) => {
                          setUsernameEditedManually(true);
                          setForm((curr) => ({ ...curr, username: event.target.value }));
                        }}
                        placeholder="e.g. karthik"
                      />
                    </label>

                    <label className="field-label">
                      Login email
                      <input
                        className="field-control"
                        type="email"
                        required
                        value={form.email}
                        onChange={(event) =>
                          setForm((curr) => ({ ...curr, email: event.target.value }))
                        }
                        placeholder="karthik@shivtravels.com"
                      />
                    </label>

                    <label className="field-label">
                      Password
                      <div className="landing-password-wrap">
                        <input
                          className="field-control"
                          required
                          type={showPassword ? "text" : "password"}
                          value={form.password}
                          onChange={(event) =>
                            setForm((curr) => ({ ...curr, password: event.target.value }))
                          }
                          placeholder="Set login password"
                        />
                        <button
                          type="button"
                          className="landing-password-toggle"
                          aria-label={showPassword ? "Hide user password" : "Show user password"}
                          onClick={() => setShowPassword((prev) => !prev)}
                        >
                          {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </label>

                    <label className="field-label">
                      Phone
                      <input
                        className="field-control"
                        value={form.phone}
                        onChange={(event) =>
                          setForm((curr) => ({ ...curr, phone: event.target.value }))
                        }
                        placeholder="+91 98400 00000"
                      />
                    </label>

                    <label className="field-label">
                      Designation
                      <input
                        className="field-control"
                        value={form.designation}
                        onChange={(event) =>
                          setForm((curr) => ({ ...curr, designation: event.target.value }))
                        }
                        placeholder="Travel Consultant"
                      />
                    </label>

                    <label className="field-label">
                      Role
                      <select
                        className="field-control"
                        disabled={isPrimaryAdmin}
                        value={form.role}
                        onChange={(event) =>
                          setForm((curr) => ({
                            ...curr,
                            role: event.target.value as DeskUserRole,
                          }))
                        }
                      >
                        <option value="user">Staff User</option>
                        <option value="admin">Administrator</option>
                      </select>
                    </label>

                    <label className="field-label">
                      Account status
                      <select
                        className="field-control"
                        disabled={isPrimaryAdmin}
                        value={form.status}
                        onChange={(event) =>
                          setForm((curr) => ({
                            ...curr,
                            status: event.target.value as DeskUserStatus,
                          }))
                        }
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </label>
                  </div>
                </PackageFormSection>
              </div>

              <div className="lead-form-col lead-form-aside">
                <PackageFormSection
                  step={2}
                  icon={<LayoutGrid size={13} />}
                  title="Module Visibility"
                  subtitle="Choose which modules appear for this user"
                >
                  <ModulePermissionPicker
                    role={form.role}
                    selectedModules={form.allowedModules}
                    onChange={(nextModules) =>
                      setForm((curr) => ({ ...curr, allowedModules: nextModules }))
                    }
                  />
                </PackageFormSection>
              </div>
            </div>

            <div className="modal-footer lead-form-footer">
              <Button variant="outline" type="button" onClick={() => setMode("list")}>
                Cancel
              </Button>
              <div className="lead-footer-actions">
                {!editingUser && (
                  <Button
                    variant="outline"
                    type="button"
                    onClick={() => saveSingleUser(true)}
                  >
                    <Plus size={14} /> Save &amp; Add Another
                  </Button>
                )}
                <Button className="button-hero" type="submit">
                  <Check size={14} /> {editingUser ? "Update User" : "Create User"}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (mode === "batch") {
    return (
      <div className="quotes-workspace packages-workspace">
        <SunlitHeroBanner
          title="Add Multiple Users"
          countLabel={`${batchRows.length} rows`}
          ariaLabel="Batch add users header"
          actions={
            <Button type="button" variant="outline" size="sm" onClick={() => setMode("list")}>
              Back to Users
            </Button>
          }
        />

        <div className="module-form-page-card">
          <form className="modal-form-grid lead-adv-form" onSubmit={handleBatchSubmit}>
            <PackageFormSummary
              kicker="Bulk Team Onboarding"
              title={`Create ${batchRows.length} Staff Accounts`}
              meta={`Shared module template: ${batchModules.length} module${batchModules.length === 1 ? "" : "s"} enabled`}
              ariaLabel="Batch user onboarding summary"
              statusText="Staff Users"
              statusActive
            />

            {batchError && (
              <div className="login-error-alert" role="alert">
                {batchError}
              </div>
            )}

            <PackageFormSection
              step={1}
              icon={<Users size={13} />}
              title="Staff Accounts"
              subtitle="Add multiple team members in one pass"
              rightSlot={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setBatchRows((curr) => [...curr, createEmptyBatchRow(curr.length + 1)])
                  }
                >
                  <Plus size={14} /> Add Row
                </Button>
              }
            >
              <div className="users-batch-list">
                {batchRows.map((row, index) => (
                  <div key={row.key} className="users-batch-row">
                    <span className="users-batch-index">#{index + 1}</span>
                    <input
                      className="field-control"
                      aria-label={`Row ${index + 1} full name`}
                      placeholder="Full name *"
                      value={row.name}
                      onChange={(event) => {
                        const val = event.target.value;
                        setBatchRows((curr) =>
                          curr.map((item) =>
                            item.key === row.key
                              ? {
                                  ...item,
                                  name: val,
                                  username: item.username || slugifyUsername(val),
                                }
                              : item,
                          ),
                        );
                      }}
                    />
                    <input
                      className="field-control"
                      aria-label={`Row ${index + 1} username`}
                      placeholder="Username *"
                      value={row.username}
                      onChange={(event) => {
                        const val = event.target.value;
                        setBatchRows((curr) =>
                          curr.map((item) =>
                            item.key === row.key ? { ...item, username: val } : item,
                          ),
                        );
                      }}
                    />
                    <input
                      className="field-control"
                      aria-label={`Row ${index + 1} email`}
                      type="email"
                      placeholder="Email *"
                      value={row.email}
                      onChange={(event) => {
                        const val = event.target.value;
                        setBatchRows((curr) =>
                          curr.map((item) =>
                            item.key === row.key ? { ...item, email: val } : item,
                          ),
                        );
                      }}
                    />
                    <input
                      className="field-control"
                      aria-label={`Row ${index + 1} password`}
                      type="text"
                      placeholder="Password *"
                      value={row.password}
                      onChange={(event) => {
                        const val = event.target.value;
                        setBatchRows((curr) =>
                          curr.map((item) =>
                            item.key === row.key ? { ...item, password: val } : item,
                          ),
                        );
                      }}
                    />
                    <input
                      className="field-control"
                      aria-label={`Row ${index + 1} designation`}
                      placeholder="Designation"
                      value={row.designation}
                      onChange={(event) => {
                        const val = event.target.value;
                        setBatchRows((curr) =>
                          curr.map((item) =>
                            item.key === row.key ? { ...item, designation: val } : item,
                          ),
                        );
                      }}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove row ${index + 1}`}
                      disabled={batchRows.length <= 1}
                      onClick={() =>
                        setBatchRows((curr) => curr.filter((item) => item.key !== row.key))
                      }
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                ))}
              </div>
            </PackageFormSection>

            <PackageFormSection
              step={2}
              icon={<LayoutGrid size={13} />}
              title="Default Modules for Created Users"
              subtitle="You can also customize modules per user anytime later"
            >
              <ModulePermissionPicker
                role="user"
                selectedModules={batchModules}
                onChange={setBatchModules}
              />
            </PackageFormSection>

            <div className="modal-footer lead-form-footer">
              <Button variant="outline" type="button" onClick={() => setMode("list")}>
                Cancel
              </Button>
              <Button className="button-hero" type="submit">
                <UserPlus size={14} /> Create Users
              </Button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="quotes-workspace packages-workspace">
      <SunlitHeroBanner
        title="Users"
        countLabel={`${users.length} accounts · ${stats.activeStaff} staff`}
        ariaLabel="Users command header"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="dash-hero-btn-soft"
              onClick={openBatchCreate}
            >
              <Users size={14} />
              <span>Add Multiple Users</span>
            </Button>
            <Button
              type="button"
              size="sm"
              className="button-hero leads-hero-add"
              onClick={openCreateSingle}
            >
              <UserPlus size={14} />
              <span>Add User</span>
            </Button>
          </>
        }
      />

      <div className="leads-insights-panel">
        <section className="dash-kpi-grid" aria-label="Team access metrics">
          <div className="dash-kpi-card">
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle amber">
                <Users size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Total Accounts</span>
                <strong className="dash-kpi-value">{stats.total}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill warning">{stats.adminCount} admin</span>
              <span className="dash-kpi-hint">{stats.activeStaff} active staff</span>
            </div>
          </div>

          <div className="dash-kpi-card">
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle green">
                <UserCheck size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Active Staff</span>
                <strong className="dash-kpi-value">{stats.activeStaff}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill positive">Login enabled</span>
              <span className="dash-kpi-hint">Module-scoped desks</span>
            </div>
          </div>

          <div className="dash-kpi-card">
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle purple">
                <SlidersHorizontal size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Assigned Leads</span>
                <strong className="dash-kpi-value">{stats.assignedLeadCount}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill purple">{leads.length} total leads</span>
              <span className="dash-kpi-hint">Private per user</span>
            </div>
          </div>

          <div className="dash-kpi-card">
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle blue">
                <UserX size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Inactive Users</span>
                <strong className="dash-kpi-value">{stats.inactiveCount}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill blue">Blocked login</span>
              <span className="dash-kpi-hint">Toggle anytime</span>
            </div>
          </div>
        </section>
      </div>

      <div className="leads-toolbar leads-toolbar-unified packages-toolbar">
        <div className="leads-stage-tabs" role="group" aria-label="User role filter">
          {(
            [
              { key: "All", label: "All", count: users.length },
              { key: "admin", label: "Admins", count: stats.adminCount },
              {
                key: "user",
                label: "Staff Users",
                count: users.filter((u) => u.role === "user").length,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              className="leads-stage-pill"
              data-active={roleFilter === tab.key}
              onClick={() => setRoleFilter(tab.key)}
            >
              <span>{tab.label}</span>
              <b>{tab.count}</b>
            </button>
          ))}
        </div>

        <div className="leads-toolbar-right">
          <label className="leads-search-input">
            <Search size={15} />
            <input
              aria-label="Search users"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Search users..."
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear user search"
                onClick={() => onQueryChange("")}
              >
                <X size={13} />
              </button>
            )}
          </label>

          <select
            aria-label="Filter by user status"
            className="field-control users-status-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as "All" | DeskUserStatus)}
          >
            <option value="All">All statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      <div className="quotes-surface data-surface table-scroll">
        <table className="data-table data-table-compact">
          <thead>
            <tr>
              <th>User</th>
              <th>Credentials</th>
              <th>Role &amp; Status</th>
              <th>Assigned Leads</th>
              <th>Visible Modules</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={6} className="empty-state">
                  No users match the current filter.
                </td>
              </tr>
            ) : (
              filteredUsers.map((user) => {
                const isPrimaryAdmin = user.id === DEFAULT_ADMIN_USER.id;
                const isSelf = user.id === currentUser.id;
                const assignedCount = assignedCountsByUserId[user.id] ?? 0;

                return (
                  <tr key={user.id}>
                    <td>
                      <div className="users-cell-identity">
                        <span className="leads-card-avatar users-avatar-badge" data-role={user.role}>
                          {getUserInitials(user.name)}
                        </span>
                        <div>
                          <div className="users-name-row">
                            <strong>{user.name}</strong>
                            <span className="booking-code">{user.id}</span>
                          </div>
                          <span className="table-inline-muted">
                            @{user.username}
                            {user.designation ? ` · ${user.designation}` : ""}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="users-cred-cell">
                        <span>{user.email}</span>
                        {user.phone && <span className="table-inline-muted">{user.phone}</span>}
                      </div>
                    </td>

                    <td>
                      <div className="users-role-status-cell">
                        <span className="users-role-pill" data-role={user.role}>
                          {user.role === "admin" ? "Admin" : "Staff"}
                        </span>
                        <button
                          type="button"
                          className="users-status-toggle"
                          data-status={user.status}
                          disabled={isPrimaryAdmin || isSelf}
                          title={
                            isPrimaryAdmin || isSelf
                              ? "Primary/active admin status locked"
                              : "Toggle active/inactive"
                          }
                          onClick={() => {
                            const nextStatus: DeskUserStatus =
                              user.status === "Active" ? "Inactive" : "Active";
                            onUpdateUser({ ...user, status: nextStatus });
                            onNotify(`${user.name} marked ${nextStatus}`);
                          }}
                        >
                          {user.status}
                        </button>
                      </div>
                    </td>

                    <td>
                      <span className="users-lead-count-pill">
                        {assignedCount} lead{assignedCount === 1 ? "" : "s"}
                      </span>
                    </td>

                    <td>
                      {user.role === "admin" ? (
                        <span className="users-module-chip is-admin">All Modules + Users</span>
                      ) : user.allowedModules.length === 0 ? (
                        <span className="users-module-chip is-empty">No modules enabled</span>
                      ) : (
                        <div className="users-module-chips">
                          {user.allowedModules.slice(0, 4).map((mod) => (
                            <span key={mod} className="users-module-chip">
                              {mod}
                            </span>
                          ))}
                          {user.allowedModules.length > 4 && (
                            <span className="users-module-chip is-more">
                              +{user.allowedModules.length - 4} more
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    <td>
                      <div className="users-row-actions">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="users-login-btn"
                          aria-label={`Login as ${user.name}`}
                          title={
                            isSelf
                              ? "Currently logged in as this user"
                              : user.status !== "Active"
                                ? "Activate user to log in"
                                : `Login as ${user.name}`
                          }
                          disabled={isSelf || user.status !== "Active"}
                          onClick={() => onLoginAsUser(user)}
                        >
                          <LogIn size={13} />
                          <span>Login</span>
                        </Button>
                        {user.role !== "admin" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            aria-label={`Configure modules for ${user.name}`}
                            onClick={() => openModulesModal(user)}
                          >
                            <LayoutGrid size={13} />
                            <span>Modules</span>
                          </Button>
                        )}
                        <button
                          type="button"
                          className="leads-card-icon-btn"
                          aria-label={`Edit user ${user.name}`}
                          title="Edit user"
                          onClick={() => openEditSingle(user)}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="leads-card-icon-btn is-danger"
                          aria-label={`Delete user ${user.name}`}
                          title={
                            isPrimaryAdmin || isSelf
                              ? "Cannot delete active primary admin"
                              : "Delete user"
                          }
                          disabled={isPrimaryAdmin || isSelf}
                          onClick={() => onDeleteUser(user)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {moduleModalUser && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModuleModalUser(null);
          }}
        >
          <section
            className="modal-dialog modal-dialog-wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-modules-modal-title"
          >
            <div className="modal-header">
              <div>
                <span className="eyebrow">Module Permissions</span>
                <h2 id="user-modules-modal-title">
                  Configure Modules for {moduleModalUser.name}
                </h2>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close module configuration"
                onClick={() => setModuleModalUser(null)}
              >
                <X />
              </Button>
            </div>

            <div className="modal-form-grid">
              <ModulePermissionPicker
                role={moduleModalUser.role}
                selectedModules={moduleModalSelection}
                onChange={setModuleModalSelection}
              />

              <div className="modal-footer">
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => setModuleModalUser(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  className="button-hero"
                  onClick={() => {
                    const updated: DeskUser = {
                      ...moduleModalUser,
                      allowedModules: normalizeUserAllowedModules(
                        moduleModalUser.role,
                        moduleModalSelection,
                      ),
                    };
                    onUpdateUser(updated);
                    onNotify(
                      `Updated modules for ${updated.name} (${updated.allowedModules.length} enabled)`,
                    );
                    setModuleModalUser(null);
                  }}
                >
                  <Check size={14} /> Save Modules
                </Button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
