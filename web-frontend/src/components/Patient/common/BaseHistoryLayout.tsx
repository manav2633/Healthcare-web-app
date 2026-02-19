import React, { useState, useRef, useEffect, useMemo } from "react";
import { Flex, Box } from "@chakra-ui/react";
import { useRouter } from "next/router";

interface SidePanelConfig {
  isVisible: boolean;
  width: string;
  isResizing: boolean;
}

interface BaseLayoutHookReturn {
  panelWidthPercent: number;
  setPanelWidthPercent: (width: number) => void;
  isResizing: boolean;
  containerRef: React.RefObject<HTMLDivElement>;
  handleMouseDown: (e: React.MouseEvent) => void;
  activeSidePanelWidth: string;
  updateQuery: (tab?: string, form?: string) => void;
}

export const useBaseHistoryLayout = (
  anySidePanelVisible: boolean,
  minWidthPercent = 20,
  maxWidthPercent = 80,
  defaultWidth = 50
): BaseLayoutHookReturn => {
  const router = useRouter();
  const [panelWidthPercent, setPanelWidthPercent] = useState(defaultWidth);
  const [isResizing, setIsResizing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeSidePanelWidth = useMemo(() => {
    if (!anySidePanelVisible) return "0%";
    return `${panelWidthPercent}%`;
  }, [anySidePanelVisible, panelWidthPercent]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsResizing(true);
    e.preventDefault();
  };

  const updateQuery = (tab?: string, form?: string) => {
    router.replace(
      {
        pathname: router.pathname,
        query: tab ? { tab, mode: "sidepanel" } : form ? { form, mode: "sidepanel" } : {},
      },
      undefined,
      { shallow: true }
    );
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing || !containerRef.current) return;

      const containerRect = containerRef.current.getBoundingClientRect();
      const containerWidth = containerRect.width;
      const mouseX = e.clientX - containerRect.left;

      const newWidthPercent = (mouseX / containerWidth) * 100;

      if (newWidthPercent >= minWidthPercent && newWidthPercent <= maxWidthPercent) {
        setPanelWidthPercent(newWidthPercent);
      }
    };

    const handleMouseUp = () => setIsResizing(false);

    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing, minWidthPercent, maxWidthPercent]);

  return {
    panelWidthPercent,
    setPanelWidthPercent,
    isResizing,
    containerRef,
    handleMouseDown,
    activeSidePanelWidth,
    updateQuery,
  };
};

export const ResizeHandle: React.FC<{
  isResizing: boolean;
  handleMouseDown: (e: React.MouseEvent) => void;
  setPanelWidthPercent: (width: number) => void;
  minWidthPercent: number;
  maxWidthPercent: number;
}> = ({ isResizing, handleMouseDown, setPanelWidthPercent, minWidthPercent, maxWidthPercent }) => (
  <Box
    width="6px"
    cursor="col-resize"
    bg={isResizing ? "teal.500" : "transparent"}
    _hover={{ bg: "teal.200" }}
    transition="background-color 0.2s"
    onMouseDown={handleMouseDown}
    onDoubleClick={() => setPanelWidthPercent(50)}
    position="relative"
    flexShrink={0}
    userSelect="none"
    sx={{
      "&:hover .arrow-button": {
        opacity: 1,
        visibility: "visible",
      },
    }}
  >
    <Box
      className="arrow-button"
      position="absolute"
      top="50%"
      left="-20px"
      transform="translateY(-50%)"
      width="18px"
      height="32px"
      bg="gray.400"
      borderRadius="md"
      _hover={{ bg: "teal.500", transform: "translateY(-50%) scale(1.1)" }}
      transition="all 0.2s"
      display="flex"
      alignItems="center"
      justifyContent="center"
      cursor="pointer"
      onClick={(e) => {
        e.stopPropagation();
        setPanelWidthPercent(minWidthPercent);
      }}
      color="white"
      fontSize="14px"
      fontWeight="bold"
      opacity={0}
      visibility="hidden"
      zIndex={10}
    >
      &lt;
    </Box>

    <Box
      position="absolute"
      top="50%"
      left="50%"
      transform="translate(-50%, -50%)"
      width="12px"
      height="50px"
      bg={isResizing ? "teal.500" : "gray.300"}
      borderRadius="full"
      _hover={{ bg: "teal.500" }}
      transition="background-color 0.2s"
      display="flex"
      alignItems="center"
      justifyContent="center"
    >
      <Box width="2px" height="24px" bg="white" borderRadius="full" mr="2px" />
      <Box width="2px" height="24px" bg="white" borderRadius="full" />
    </Box>

    <Box
      className="arrow-button"
      position="absolute"
      top="50%"
      right="-20px"
      transform="translateY(-50%)"
      width="18px"
      height="32px"
      bg="gray.400"
      borderRadius="md"
      _hover={{ bg: "teal.500", transform: "translateY(-50%) scale(1.1)" }}
      transition="all 0.2s"
      display="flex"
      alignItems="center"
      justifyContent="center"
      cursor="pointer"
      onClick={(e) => {
        e.stopPropagation();
        setPanelWidthPercent(maxWidthPercent);
      }}
      color="white"
      fontSize="14px"
      fontWeight="bold"
      opacity={0}
      visibility="hidden"
      zIndex={10}
    >
      &gt;
    </Box>
  </Box>
);

export const BaseLayoutContainer: React.FC<{
  children: React.ReactNode;
  containerRef: React.RefObject<HTMLDivElement>;
}> = ({ children, containerRef }) => (
  <Flex
    height="100%"
    width="85%"
    border="1px solid #e2e8f0"
    borderRadius="md"
    ref={containerRef}
    position="relative"
    margin="0 auto"
    overflow="hidden"
  >
    {children}
  </Flex>
);