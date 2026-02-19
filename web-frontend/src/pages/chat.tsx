import Chat from "@/components/Chat/Chat";

export default function ChatPage() {
  return (
    <div className="container mx-auto p-6">
      <Chat
        appointmentId={206}
        consultationType="OPD"
        patientId={319}
        doctorId={12}
      />
    </div>
  );
}