// pages/master/patient-list.tsx
import OmniTable from "@/components/OmniTable";
import { createColumnHelper } from "@tanstack/react-table";
import { useEffect, useState } from "react";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import AsyncSelect from "react-select/async";
import { HStack } from "@chakra-ui/react";
import { fetcher } from "@/services/fetcher";
import { useUserStore } from "@/stores/user-store";

const cols = createColumnHelper<any>();

const PatientListPage = () => {
  const user = useUserStore.use.user();
  const [tenant, setTenant] = useState<any>(null);
  const [branch, setBranch] = useState<any>(null);

  const tableState = useOmniTable({
    apiPath: "/user/master/patient-list",
    initialSort: { column: "firstName", direction: 1 },
  });

  // Auto-set tenant for non-SUPER_ADMIN
  useEffect(() => {
    if (user?.roles !== "SUPER_ADMIN" && user?.tenantId) {
      const autoTenant = {
        value: user.tenantId,
        label: `${user.tenantName || "My Tenant"} (${user.tenantId})`,
      };
      setTenant(autoTenant);
    }
  }, [user]);

  useEffect(() => {
    tableState.setApiParams({
      tenantId: tenant?.value || (user?.roles !== "SUPER_ADMIN" ? user?.tenantId : null),
      branchId: branch?.value || null,
    });
  }, [tenant, branch, user]);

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

  const columns = [
    cols.accessor("firstName", {
      header: "First Name",
      enableSorting: true,
      cell: ({ row }) => row.original.firstName || "-",
    }),
    cols.accessor("lastName", {
      header: "Last Name",
      enableSorting: true,
      cell: ({ row }) => row.original.lastName || "-",
    }),
    cols.accessor("email", {
      header: "Email",
      enableSorting: true,
    }),
    cols.accessor("mobile", {
      header: "Mobile",
      enableSorting: true,
    }),
    cols.accessor("gender", {
      header: "Gender",
      enableSorting: true,
    }),
    cols.accessor("tenantName", {
      header: "Tenant",
      enableSorting: false,
    }),
    cols.accessor("branchName", {
      header: "Branch",
      enableSorting: false,
    }),
  ];

  const showTenantSelector = user?.roles === "SUPER_ADMIN";

  return (
    <div className="w-full h-full">
      <OmniTable
        title="Patient List"
        columns={columns}
        state={tableState}
        canSearch
      >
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
      </OmniTable>
    </div>
  );
};

export default PatientListPage;