import React, { useState } from "react";
import { UserPlus, QrCode } from "lucide-react";
import UserForm from "@/components/UserForm";
import { Button, Alert, AlertIcon, Center } from "@chakra-ui/react";
import { TenantQrCodeModal } from "@/components/Modals/TenantQrCodePanel";
import { useUserStore } from "@/stores/user-store";

const UserManagement: React.FC = () => {
  const user = useUserStore?.use?.user();
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);

  console.log('Current user:', user);

  const handleSuccess = () => {
    alert("User created successfully!");


    //toast.success("User created successfully!");
  };

  // Check if user data is available
  if (!user) {
    return (
      <Center h="100vh" p={4}>
        <Alert status="error" maxW="md" borderRadius="md">
          <AlertIcon />
          Failed to load user data. Please refresh the page.
        </Alert>
      </Center>
    );
  }

  return (
    <div className="w-full h-full bg-gray-50">
      <div className="mx-auto">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-teal-100 rounded-lg">
                  <UserPlus className="w-6 h-6 text-teal-600" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Create New User
                  </h2>
                  <p className="text-sm text-gray-600">
                    Fill in the details to add a new user
                  </p>
                </div>
              </div>
              
              {/* QR Code Button - Only show if user has tenant */}
              {user.tenantId && (
                <Button
                  onClick={() => setIsQrModalOpen(true)}
                  colorScheme="teal"
                  variant="outline"
                  leftIcon={<QrCode className="w-5 h-5" />}
                >
                  QR Code
                </Button>
              )}
            </div>
          </div>

          <div className="p-6">
            <UserForm
              currentUserRole={user.roles}
              currentUserTenantId={user.tenantId}
              currentUserBranchId={user.branchId}
              onSuccess={handleSuccess}
            />
          </div>
        </div>
      </div>

      {/* QR Code Modal - Only render if user has tenant */}
      {user.tenantId && (
        <TenantQrCodeModal
          isOpen={isQrModalOpen}
          onClose={() => setIsQrModalOpen(false)}
          tenantId={user.tenantId}
        />
      )}
    </div>
  );
};

export default UserManagement;