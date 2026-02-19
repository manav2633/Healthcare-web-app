import React, { useState, useMemo, useEffect } from "react";
import {
  Button,
  Text,
  Badge,
  HStack,
  Box,
  IconButton,
  useToast,
  Spinner,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  useDisclosure,
  Tooltip,
  VStack,
} from "@chakra-ui/react";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  User,
  Plus,
  Phone,
} from "lucide-react";
import { fetcher } from "@/services/fetcher";
import { format } from "date-fns";
import { useConsultationStore } from "@/stores/consultation-store";
import { useRouter } from "next/router";
import AddPatient from "@/components/Modals/AddPatient";

interface Appointment {
  appointmentId: number;
  appointmentDate: number | string;
  appointmentTime: string | null;
  status: string;
  patientId: number;
  patientName: string;
  patientMobile: string;
  doctorId: number;
  doctorName: string;
}

interface AppointmentsByDate {
  [date: string]: Appointment[];
}

interface CalendarAppointmentsResponse {
  success: boolean;
  data: Appointment[];
}

type ViewType = "month" | "week" | "day";

const DoctorsCalendar: React.FC = () => {
  const today = new Date();
  const [currentDate, setCurrentDate] = useState<Date>(today);
  const [view, setView] = useState<ViewType>("week");
  const [appointments, setAppointments] = useState<AppointmentsByDate>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<{
    date: string;
    time: string;
  } | null>(null);
  const toast = useToast();
  const router = useRouter();
  const { tabs, addTab, setActiveTabIndex } = useConsultationStore();
  const addPatientDisc = useDisclosure();

  const fetchAppointments = async (startDate: Date, endDate: Date) => {
    setLoading(true);
    try {
      const response = (await fetcher(
        { path: "/user/calendar-appointments" },
        {
          json: {
            startDate: format(startDate, "yyyy-MM-dd"),
            endDate: format(endDate, "yyyy-MM-dd"),
          },
        }
      )) as CalendarAppointmentsResponse;

      if (response.success) {
        const appointmentsByDate: AppointmentsByDate = {};
        response.data.forEach((apt: Appointment) => {
          let dateKey: string;
          if (typeof apt.appointmentDate === "number") {
            const date = new Date(apt.appointmentDate);
            dateKey = format(date, "yyyy-MM-dd");
          } else {
            dateKey = apt.appointmentDate;
          }

          if (!appointmentsByDate[dateKey]) {
            appointmentsByDate[dateKey] = [];
          }
          appointmentsByDate[dateKey].push(apt);
        });
        setAppointments(appointmentsByDate);
      }
    } catch (error) {
      console.error("Error fetching appointments:", error);
      toast({
        title: "Error loading appointments",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const getDateRange = () => {
      if (view === "month") {
        const firstDay = new Date(
          currentDate.getFullYear(),
          currentDate.getMonth(),
          1
        );
        const lastDay = new Date(
          currentDate.getFullYear(),
          currentDate.getMonth() + 1,
          0
        );
        return { startDate: firstDay, endDate: lastDay };
      } else if (view === "week") {
        const dayOfWeek = currentDate.getDay();
        const startOfWeek = new Date(currentDate);
        startOfWeek.setDate(currentDate.getDate() - dayOfWeek);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        return { startDate: startOfWeek, endDate: endOfWeek };
      } else {
        return { startDate: currentDate, endDate: currentDate };
      }
    };

    const { startDate, endDate } = getDateRange();
    fetchAppointments(startDate, endDate);
  }, [view, currentDate]);

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    return { daysInMonth, startingDayOfWeek };
  };

  const formatDate = (date: Date): string => {
    return format(date, "yyyy-MM-dd");
  };

  const calendarDays = useMemo(() => {
    const { daysInMonth, startingDayOfWeek } = getDaysInMonth(currentDate);
    const days: (number | null)[] = [];
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }
    return days;
  }, [currentDate]);

  const getWeekDays = (): Date[] => {
    const dayOfWeek = currentDate.getDay();
    const startOfWeek = new Date(currentDate);
    startOfWeek.setDate(currentDate.getDate() - dayOfWeek);
    const weekDays: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(startOfWeek);
      day.setDate(startOfWeek.getDate() + i);
      weekDays.push(day);
    }
    return weekDays;
  };

  const generateTimeSlots = (): string[] => {
    const slots: string[] = [];
    for (let hour = 6; hour < 22; hour++) {
      slots.push(`${hour.toString().padStart(2, "0")}:00`);
    }
    return slots;
  };

  const handleTimeSlotClick = (date: Date, time: string) => {
    const dateStr = format(date, "yyyy-MM-dd");
    setSelectedTimeSlot({ date: dateStr, time });
    addPatientDisc.onOpen();
  };

  const onSaveAppointment = () => {
    const { startDate, endDate } = (() => {
      if (view === "month") {
        const firstDay = new Date(
          currentDate.getFullYear(),
          currentDate.getMonth(),
          1
        );
        const lastDay = new Date(
          currentDate.getFullYear(),
          currentDate.getMonth() + 1,
          0
        );
        return { startDate: firstDay, endDate: lastDay };
      } else if (view === "week") {
        const dayOfWeek = currentDate.getDay();
        const startOfWeek = new Date(currentDate);
        startOfWeek.setDate(currentDate.getDate() - dayOfWeek);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        return { startDate: startOfWeek, endDate: endOfWeek };
      } else {
        return { startDate: currentDate, endDate: currentDate };
      }
    })();
    fetchAppointments(startDate, endDate);
    addPatientDisc.onClose();
  };

  const monthYear = currentDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const navigateMonth = (direction: number) => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + direction);
      return newDate;
    });
  };

  const handleDateClick = (day: number | null) => {
    if (day) {
      const clickedDate = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        day
      );
      setCurrentDate(clickedDate);
      setView("day");
    }
  };

  const getAppointmentCount = (day: number): number => {
    const dateStr = formatDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth(), day)
    );
    return appointments[dateStr]?.length || 0;
  };

  const isToday = (day: number): boolean => {
    const todayDate = new Date();
    return (
      day === todayDate.getDate() &&
      currentDate.getMonth() === todayDate.getMonth() &&
      currentDate.getFullYear() === todayDate.getFullYear()
    );
  };

  const isTodayDate = (date: Date): boolean => {
    const todayDate = new Date();
    return (
      date.getDate() === todayDate.getDate() &&
      date.getMonth() === todayDate.getMonth() &&
      date.getFullYear() === todayDate.getFullYear()
    );
  };

  const getAppointmentsAtTime = (
    dateStr: string,
    timeStr: string
  ): Appointment[] => {
    const dayAppointments = appointments[dateStr] || [];
    return dayAppointments.filter((apt) => {
      if (!apt.appointmentTime) return false;
      const aptHour = parseInt(apt.appointmentTime.split(":")[0]);
      const slotHour = parseInt(timeStr.split(":")[0]);
      return aptHour === slotHour;
    });
  };

  const handleAppointmentClick = (appointment: Appointment) => {
    const existingTabIndex = tabs.findIndex(
      (tab) =>
        tab.patient?.id === appointment.patientId ||
        tab.patient?.patientId === appointment.patientId
    );

    if (existingTabIndex !== -1) {
      setActiveTabIndex(existingTabIndex);
      router.push("/patient-consultation");
    } else {
      addTab({
        name: appointment.patientName,
        id: appointment.patientId,
        patientId: appointment.patientId,
        consultationType: "opd",
      });
      router.push("/patient-consultation");
    }
  };

  const weekDays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

  const renderMonthView = () => (
    <div className="grid grid-cols-7 border-t">
      {calendarDays.map((day, index) => {
        const appointmentCount = day ? getAppointmentCount(day) : 0;
        const isTodayDate = day && isToday(day);
        const dateStr = day
          ? formatDate(
            new Date(currentDate.getFullYear(), currentDate.getMonth(), day)
          )
          : "";

        return (
          <div
            key={index}
            onClick={() => handleDateClick(day)}
            className={`
              min-h-[100px] p-2 border-r border-b cursor-pointer relative
              ${!day ? "bg-gray-50/50" : "bg-white hover:bg-blue-50/30"}
              ${isTodayDate ? "bg-blue-50" : ""}
              transition-all duration-200
            `}
          >
            {day && (
              <div className="h-full flex flex-col">
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`
                      text-sm font-medium
                      ${isTodayDate
                        ? "bg-blue-600 text-white w-7 h-7 rounded-full flex items-center justify-center text-xs"
                        : "text-gray-700"
                      }
                    `}
                  >
                    {day}
                  </span>
                  {appointmentCount > 0 && (
                    <Badge
                      colorScheme="blue"
                      fontSize="10px"
                      px={1.5}
                      py={0.5}
                      borderRadius="full"
                    >
                      {appointmentCount}
                    </Badge>
                  )}
                </div>
                {appointmentCount > 0 && (
                  <div className="flex-1 space-y-1">
                    {appointments[dateStr]?.slice(0, 2).map((apt) => (
                      <div
                        key={apt.appointmentId}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAppointmentClick(apt);
                        }}
                        className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded truncate hover:bg-blue-200 cursor-pointer transition-colors"
                      >
                        <div className="font-semibold text-[10px]">
                          {apt.appointmentTime || "No time"}
                        </div>
                        <div className="truncate text-[10px]">
                          {apt.patientName}
                        </div>
                      </div>
                    ))}
                    {appointmentCount > 2 && (
                      <div className="text-[10px] text-gray-500 pl-2">
                        +{appointmentCount - 2} more
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  const renderWeekView = () => {
    const weekDates = getWeekDays();
    const timeSlots = generateTimeSlots();

    return (
      <div className="border rounded-lg bg-white overflow-hidden">
        <div className="grid grid-cols-8 border-b bg-gray-50/50 sticky top-0 z-10">
          <div className="col-span-1 p-2 border-r flex items-center justify-center">
            <Clock size={14} className="text-gray-400" />
          </div>
          {weekDates.map((date, index) => {
            const isToday = isTodayDate(date);
            return (
              <div
                key={index}
                className={`p-2 text-center border-r last:border-r-0 ${isToday ? "bg-blue-50" : ""
                  }`}
              >
                <div className="text-[10px] font-semibold text-gray-500 uppercase">
                  {date
                    .toLocaleDateString("en-US", { weekday: "short" })
                    .toUpperCase()}
                </div>
                <div
                  className={`text-lg font-bold mt-0.5 ${isToday
                      ? "bg-blue-600 text-white w-8 h-8 rounded-full flex items-center justify-center mx-auto"
                      : "text-gray-700"
                    }`}
                >
                  {date.getDate()}
                </div>
              </div>
            );
          })}
        </div>

        <div
          className="overflow-y-auto"
          style={{ maxHeight: "calc(100vh - 220px)" }}
        >
          {timeSlots.map((timeSlot) => (
            <div
              key={timeSlot}
              className="grid grid-cols-8 border-b hover:bg-gray-50/30 transition-colors"
            >
              <div className="col-span-1 p-2 border-r bg-gray-50/30">
                <div className="text-[11px] font-medium text-gray-600 text-right pr-2">
                  {timeSlot}
                </div>
              </div>

              {weekDates.map((date, dayIndex) => {
                const dateStr = formatDate(date);
                const appointmentsAtTime = getAppointmentsAtTime(
                  dateStr,
                  timeSlot
                );
                const isToday = isTodayDate(date);

                return (
                  <div
                    key={dayIndex}
                    className={`relative min-h-[50px] border-r last:border-r-0 p-1 ${isToday ? "bg-blue-50/20" : ""
                      }`}
                  >
                    {appointmentsAtTime.length > 0 ? (
                      <div className="space-y-1">
                        {appointmentsAtTime.map((apt) => (
                          <Tooltip
                            key={apt.appointmentId}
                            label={
                              <VStack align="start" spacing={0.5} p={1}>
                                <Text mb={0}  fontSize="xs" fontWeight="semibold">
                                  {apt.patientName}
                                </Text>
                                <Text mb={0} fontSize="10px" color="gray.300">
                                  {apt.appointmentTime}
                                </Text>
                                <Text mb={0} fontSize="10px" color="gray.300">
                                  {apt.patientMobile}
                                </Text>
                              </VStack>
                            }
                            placement="top"
                            hasArrow
                            bg="gray.800"
                          >
                            <Box
                              p={1.5}
                              borderLeftWidth="2px"
                              borderLeftColor={
                                apt.status === "COMPLETED"
                                  ? "green.500"
                                  : apt.status === "CANCELLED"
                                    ? "red.500"
                                    : "blue.500"
                              }
                              borderRadius="md"
                              bg={
                                apt.status === "COMPLETED"
                                  ? "green.50"
                                  : apt.status === "CANCELLED"
                                    ? "red.50"
                                    : "blue.50"
                              }
                              cursor="pointer"
                              onClick={() => handleAppointmentClick(apt)}
                              _hover={{
                                bg:
                                  apt.status === "COMPLETED"
                                    ? "green.100"
                                    : apt.status === "CANCELLED"
                                      ? "red.100"
                                      : "blue.100",
                              }}
                              fontSize="xs"
                            >
                              <Text mb={0}
                                fontWeight="semibold"
                                noOfLines={1}
                                fontSize="10px"
                              >
                                {apt.appointmentTime}
                              </Text>
                              <Text mb={0} noOfLines={1} fontSize="10px">
                                {apt.patientName}
                              </Text>
                            </Box>
                          </Tooltip>
                        ))}
                      </div>
                    ) : (
                      <div
                        className="w-full h-full min-h-[50px] cursor-pointer hover:bg-blue-50/50 rounded transition-colors flex items-center justify-center group"
                        onClick={() => handleTimeSlotClick(date, timeSlot)}
                      >
                        <Plus
                          size={14}
                          className="text-gray-300 group-hover:text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };
  const renderDayView = () => {
    const dateStr = formatDate(currentDate);
    const dayAppointments = appointments[dateStr] || [];
    const timeSlots = generateTimeSlots();

    return (
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-4">
          <div className="text-2xl font-bold text-gray-800">
            {currentDate.toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </div>
          {dayAppointments.length > 0 && (
            <Badge colorScheme="blue" fontSize="sm" mt={2}>
              {dayAppointments.length} appointments
            </Badge>
          )}
        </div>

        <div className="border rounded-lg bg-white overflow-hidden">
          <div className="divide-y">
            {timeSlots.map((timeSlot) => {
              const appointmentsAtTime = getAppointmentsAtTime(
                dateStr,
                timeSlot
              );
              const hour = parseInt(timeSlot.split(":")[0]);

              if (hour < 6 || hour >= 22) return null;

              return (
                <div
                  key={timeSlot}
                  className="grid grid-cols-12 hover:bg-gray-50/30 transition-colors"
                >
                  <div className="col-span-2 p-3 border-r bg-gray-50/30">
                    <div className="text-sm font-semibold text-gray-700">
                      {timeSlot}
                    </div>
                  </div>

                  <div className="col-span-10 p-2">
                    {appointmentsAtTime.length > 0 ? (
                      <div className="space-y-2">
                        {appointmentsAtTime.map((apt) => (
                          <Box
                            key={apt.appointmentId}
                            p={3}
                            borderWidth="1px"
                            borderLeftWidth="3px"
                            borderLeftColor={
                              apt.status === "COMPLETED"
                                ? "green.500"
                                : apt.status === "CANCELLED"
                                  ? "red.500"
                                  : "blue.500"
                            }
                            borderRadius="md"
                            bg="white"
                            cursor="pointer"
                            _hover={{ bg: "blue.50" }}
                            onClick={() => handleAppointmentClick(apt)}
                            transition="all 0.2s"
                          >
                            <HStack justify="space-between" mb={2}>
                              <HStack spacing={2}>
                                <Clock size={14} className="text-gray-500" />
                                <Text mb={0} fontSize="sm" fontWeight="bold">
                                  {apt.appointmentTime}
                                </Text>
                                <Badge
                                  colorScheme={
                                    apt.status === "COMPLETED"
                                      ? "green"
                                      : apt.status === "CANCELLED"
                                        ? "red"
                                        : "blue"
                                  }
                                  fontSize="10px"
                                >
                                  {apt.status}
                                </Badge>
                              </HStack>
                            </HStack>
                            <HStack spacing={2} mb={1}>
                              <User size={14} className="text-gray-500" />
                              <Text mb={0} fontSize="sm" fontWeight="semibold">
                                {apt.patientName}
                              </Text>
                            </HStack>
                            {apt.patientMobile && (
                              <HStack spacing={2}>
                                <Phone size={12} className="text-gray-400" />
                                <Text mb={0} fontSize="xs" color="gray.600">
                                  {apt.patientMobile}
                                </Text>
                              </HStack>
                            )}
                          </Box>
                        ))}
                      </div>
                    ) : (
                      <div
                        className="h-12 flex items-center justify-center text-gray-300 text-xs cursor-pointer hover:bg-blue-50/50 rounded transition-colors"
                        onClick={() => handleTimeSlotClick(currentDate, timeSlot)}
                      >
                        <Plus size={14} className="mr-1" /> Add appointment
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full h-full bg-gray-50/30">
      <div className="max-w-full mx-auto bg-white rounded-lg border p-4">
        <div className="flex items-center justify-between mb-4 pb-3 border-b">
          <h1 className="text-xl font-bold text-gray-800">Calendar</h1>

          <div className="flex items-center gap-3">
            <Button
              leftIcon={<Plus size={16} />}
              colorScheme="blue"
              size="sm"
              onClick={addPatientDisc.onOpen}
              borderRadius="md"
            >
              New Appointment
            </Button>

            <div className="flex items-center gap-1 bg-gray-50 rounded-md p-1">
              <IconButton
                icon={<ChevronLeft size={18} />}
                onClick={() => {
                  if (view === "month") {
                    navigateMonth(-1);
                  } else if (view === "week") {
                    setCurrentDate((prev) => {
                      const newDate = new Date(prev);
                      newDate.setDate(prev.getDate() - 7);
                      return newDate;
                    });
                  } else {
                    setCurrentDate((prev) => {
                      const newDate = new Date(prev);
                      newDate.setDate(prev.getDate() - 1);
                      return newDate;
                    });
                  }
                }}
                size="sm"
                variant="ghost"
                aria-label="Previous"
              />
              <Text mb={0} className="text-sm font-semibold min-w-[180px] text-center">
                {view === "month"
                  ? monthYear
                  : view === "week"
                    ? `Week of ${format(getWeekDays()[0], "MMM d, yyyy")}`
                    : format(currentDate, "MMM d, yyyy")}
              </Text>
              <IconButton
                icon={<ChevronRight size={18} />}
                onClick={() => {
                  if (view === "month") {
                    navigateMonth(1);
                  } else if (view === "week") {
                    setCurrentDate((prev) => {
                      const newDate = new Date(prev);
                      newDate.setDate(prev.getDate() + 7);
                      return newDate;
                    });
                  } else {
                    setCurrentDate((prev) => {
                      const newDate = new Date(prev);
                      newDate.setDate(prev.getDate() + 1);
                      return newDate;
                    });
                  }
                }}
                size="sm"
                variant="ghost"
                aria-label="Next"
              />
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setCurrentDate(new Date())}
              borderRadius="md"
            >
              Today
            </Button>

            <div className="flex gap-1 bg-gray-50 rounded-md p-1">
              <Button
                colorScheme={view === "month" ? "blue" : "gray"}
                size="sm"
                onClick={() => setView("month")}
                variant={view === "month" ? "solid" : "ghost"}
                fontSize="xs"
              >
                Month
              </Button>
              <Button
                colorScheme={view === "week" ? "blue" : "gray"}
                size="sm"
                onClick={() => setView("week")}
                variant={view === "week" ? "solid" : "ghost"}
                fontSize="xs"
              >
                Week
              </Button>
              <Button
                colorScheme={view === "day" ? "blue" : "gray"}
                size="sm"
                onClick={() => setView("day")}
                variant={view === "day" ? "solid" : "ghost"}
                fontSize="xs"
              >
                Day
              </Button>
            </div>
          </div>
        </div>

        {loading && (
          <div className="flex justify-center items-center py-20">
            <Spinner size="lg" color="blue.500" />
          </div>
        )}

        {!loading && (
          <>
            {view === "month" && (
              <div className="border rounded-lg overflow-hidden">
                <div className="grid grid-cols-7 bg-gray-50/50 border-b">
                  {weekDays.map((day) => (
                    <div
                      key={day}
                      className="p-2 text-center text-xs font-semibold text-gray-600 border-r last:border-r-0"
                    >
                      {day}
                    </div>
                  ))}
                </div>
                {renderMonthView()}
              </div>
            )}

            {view === "week" && renderWeekView()}
            {view === "day" && renderDayView()}
          </>
        )}
      </div>

      <Modal
        isOpen={addPatientDisc.isOpen}
        onClose={addPatientDisc.onClose}
        size="6xl"
        isCentered
      >
        <ModalOverlay />
        <ModalContent borderRadius="lg">
          <ModalHeader borderBottomWidth="1px" fontSize="lg">
            Book Appointment
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            <AddPatient
              onClose={addPatientDisc.onClose}
              onSave={onSaveAppointment}
              prefilledDate={selectedTimeSlot?.date}
              prefilledTime={selectedTimeSlot?.time}
            />
          </ModalBody>
        </ModalContent>
      </Modal>
    </div>
  );
};

export default DoctorsCalendar;