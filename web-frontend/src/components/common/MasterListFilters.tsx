// components/MasterListFilters.tsx
import { useEffect, useState } from "react";
import AsyncSelect from "react-select/async";
import { HStack } from "@chakra-ui/react";
import { useUserStore } from "@/stores/user-store";
import { fetcher } from "@/services/fetcher";

interface MasterListFiltersProps {
  onFiltersChange: (filters: { tenantId: number | null; branchId: number | null }) => void;
}

export default function MasterListFilters({ onFiltersChange }: MasterListFiltersProps) {
  const user = useUserStore.use.user();
  const [tenant, setTenant] = useState<any>(null);
  const [branch, setBranch] = useState<any>(null);

  // Load initial tenant for non-SUPER_ADMIN
  useEffect(() => {
    if (user?.roles !== "SUPER_ADMIN" && user?.tenantId) {
      const autoTenant = {
        value: user.tenantId,
        label: `${user.tenantName || "My Tenant"}${user.tenantId ? ` (${user.tenantId})` : ""}`,
      };
      setTenant(autoTenant);
      onFiltersChange({ tenantId: user.tenantId, branchId: null });
    }
  }, [user]);

  const loadTenants = async (input: string) => {
    if (!input) return [];
    const res = await fetcher({ path: "/user/tenants" }, { json: { keywords: input } });
    return (res?.data || []).map((t: any) => ({
      value: t.id,
      label: `${t.name} (${t.registrationNumber})`,
    }));
  };

  const loadBranches = async (input: string) => {
    if (!input) return [];
    const tid = tenant?.value || (user?.roles !== "SUPER_ADMIN" ? user?.tenantId : null);
    const res = await fetcher(
      { path: "/user/branches" },
      { json: { keywords: input, tenantId: tid } }
    );
    return (res?.data || []).map((b: any) => ({
      value: b.id,
      label: `${b.name} (${b.code})`,
    }));
  };

  useEffect(() => {
    onFiltersChange({
      tenantId: tenant?.value || (user?.roles !== "SUPER_ADMIN" ? user?.tenantId : null),
      branchId: branch?.value || null,
    });
  }, [tenant, branch, user]);

  const showTenantSelector = user?.roles === "SUPER_ADMIN";

  return (
    <HStack spacing={4} align="start" flexWrap="wrap">
      {showTenantSelector && (
        <div style={{ width: 280 }}>
          <AsyncSelect
            cacheOptions
            defaultOptions
            loadOptions={loadTenants}
            placeholder="Search tenant..."
            value={tenant}
            onChange={(val) => {
              setTenant(val);
              setBranch(null);
            }}
            isClearable
          />
        </div>
      )}
      <div style={{ width: 280 }}>
        <AsyncSelect
          cacheOptions
          defaultOptions
          loadOptions={loadBranches}
          placeholder="Search branch..."
          value={branch}
          onChange={setBranch}
          isClearable
          isDisabled={!tenant && user?.roles === "SUPER_ADMIN"}
        />
      </div>
    </HStack>
  );
}