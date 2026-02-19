import { fetcher } from "@/services/fetcher";
import { useUserStore } from "@/stores/user-store";
import { getToken } from "@/utils/token";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import Layout from "../Layout";
import scss from "./AuthGuard.module.scss";

const AuthGuard = ({ children }: React.PropsWithChildren) => {
  const router = useRouter();
  const setUser = useUserStore.use.setUser();

  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Skip authentication check for public routes
    if (isPublicRoute(router.asPath)) {
      console.log("Public route detected:", router.asPath);
      setIsAuthenticated(false);
      setIsLoading(false);
      return;
    }

    if (!getToken()) {
      console.log("No token found");
      setStatus(false);
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    fetcher({ path: "/verify" }, { signal }).then((json) => {
      if (signal.aborted) {
        return;
      }
      setStatus(json?.verified);
      if (json.verified) {
        setUser({ ...json?.user, roles: json?.user?.roles?.[0] });
      }
      console.log(json?.user);
    });

    return () => controller.abort();
  }, [router.asPath, setUser]);

  const setStatus = (isValid: boolean) => {
    console.log("AuthGuard - isValid:", isValid);
    setTimeout(() => {
      if (!isValid && isProtectedRoute(router.asPath)) {
        console.log("Redirecting to login from:", router.asPath);
        router.replace(DEFAULT_PUBLIC_ROUTE);
      }
      setIsAuthenticated(isValid);
      setIsLoading(false);
    }, 1000);
  };

  return (
    <AnimatePresence>
      {isLoading && (
        <motion.div
          className={scss.container}
          key="loader"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.3 } }}
          exit={{ opacity: 0, transition: { duration: 0.3 } }}
        >
          <div className={scss.loader} />
        </motion.div>
      )}
      {!isLoading && isAuthenticated && (
        <Layout>
          <motion.div
            style={{ width: "inherit", height: "inherit" }}
            key="page"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.4 } }}
          >
            {children}
          </motion.div>
        </Layout>
      )}
      {!isLoading && !isAuthenticated && isPublicRoute(router.asPath) && (
        <motion.div
          style={{ width: "inherit", height: "inherit" }}
          key="page"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.4 } }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const PUBLIC_ROUTES = new Set([`/`, `/public-appointment`,`/growth-chart`, `/public-pdf`]);
const DEFAULT_PUBLIC_ROUTE = `/`;

// Helper function to check if route is public (handles query parameters and trailing slashes)
const isPublicRoute = (route: string): boolean => {
  // Extract pathname without query parameters
  let pathname = route.split('?')[0];
  
  // Remove trailing slash for comparison (except for root path "/")
  if (pathname.length > 1 && pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }
  
  const isPublic = PUBLIC_ROUTES.has(pathname);
  console.log('Checking if route is public:', pathname, '→', isPublic);
  return isPublic;
};

const isProtectedRoute = (route: string) => !isPublicRoute(route);

export default AuthGuard;