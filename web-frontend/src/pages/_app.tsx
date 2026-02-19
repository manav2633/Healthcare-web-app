import AuthGuard from "@/components/AuthGuard";
import Toastify from "@/components/Toastify";
import "@/styles/globals.css";
import '@/styles/tiptap.css';
import { ChakraProvider } from "@chakra-ui/react";
import type { AppProps } from "next/app";
import "bootstrap/dist/css/bootstrap.min.css";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ChakraProvider>
      <AuthGuard>
        <Toastify />
        <Component {...pageProps} />
      </AuthGuard>
    </ChakraProvider>
  );
}
