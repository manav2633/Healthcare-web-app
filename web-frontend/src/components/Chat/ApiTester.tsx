"use client";

import { useState } from "react";
import { fetcher } from "@/services/fetcher";
import { getToken } from "@/utils/token";
import { getFingerprint } from "@/services/fingerprint";

interface ApiEndpoint {
  name: string;
  path: string;
  method: string;
  body: any;
  description: string;
}

const API_ENDPOINTS: ApiEndpoint[] = [
  {
    name: "Create Chat",
    path: "/api/chat/create",
    method: "POST",
    description: "Create a new chat with participants",
    body: {
      consultationType: "OPD",
      appointmentId: 123,
      admissionId: null,
      participants: [
        { userId: 1, role: "DOCTOR", visibleFromMessageId: null },
        { userId: 2, role: "PATIENT", visibleFromMessageId: null },
      ],
    },
  },
  {
    name: "Send Text Message",
    path: "/api/chat/message/send",
    method: "POST",
    description: "Send a text message",
    body: {
      chatId: 1,
      messageType: "TEXT",
      messageText: "Hello doctor, I need help",
      fileUrl: null,
      fileName: null,
      mimeType: null,
      parentMessageId: null,
      payload: null,
    },
  },
  {
    name: "Send File Message",
    path: "/api/chat/message/send",
    method: "POST",
    description: "Send a file attachment",
    body: {
      chatId: 1,
      messageType: "FILE",
      messageText: "Lab report attached",
      fileUrl: "https://s3.bucket.com/reports/lab_123.pdf",
      fileName: "Complete_Blood_Count.pdf",
      mimeType: "application/pdf",
      parentMessageId: null,
      payload: JSON.stringify({
        docType: "LAB_REPORT",
        documentId: 777,
      }),
    },
  },
  {
    name: "Send Action Message",
    path: "/api/chat/message/send",
    method: "POST",
    description: "Send action button (H&P form, etc.)",
    body: {
      chatId: 1,
      messageType: "ACTION",
      messageText: "Please fill H&P form",
      fileUrl: null,
      fileName: null,
      mimeType: null,
      parentMessageId: null,
      payload: JSON.stringify({
        action: "OPEN_FORM",
        form: "HNP",
        context: { appointmentId: 123 },
      }),
    },
  },
  {
    name: "Send API Result",
    path: "/api/chat/message/send",
    method: "POST",
    description: "Send API response data (medications, etc.)",
    body: {
      chatId: 1,
      messageType: "API_RESULT",
      messageText: "Current medications",
      fileUrl: null,
      fileName: null,
      mimeType: null,
      parentMessageId: null,
      payload: JSON.stringify({
        api: { name: "GET_MEDICATIONS", version: "v1" },
        response: {
          medications: [
            { name: "Amoxicillin", dose: "500mg", frequency: "TID", days: 5 },
            { name: "Paracetamol", dose: "650mg", frequency: "SOS" },
          ],
        },
      }),
    },
  },
  {
    name: "Get Messages",
    path: "/api/chat/messages/get",
    method: "POST",
    description: "Get messages with pagination",
    body: {
      chatId: 1,
      page: 0,
      size: 50,
    },
  },
  {
    name: "Get User Chats",
    path: "/api/chat/list",
    method: "POST",
    description: "Get list of user's chats",
    body: {
      consultationType: null,
      appointmentId: null,
      admissionId: null,
      status: "ACTIVE",
      page: 0,
      size: 20,
    },
  },
  {
    name: "Add Participant",
    path: "/api/chat/participant/add",
    method: "POST",
    description: "Add referral doctor or staff to chat",
    body: {
      chatId: 1,
      userId: 5,
      role: "DOCTOR",
      visibleFromMessageId: null,
    },
  },
  {
    name: "Update Participant",
    path: "/api/chat/participant/update",
    method: "POST",
    description: "Update participant status or visibility",
    body: {
      participantId: 3,
      status: "LEFT",
      visibleFromMessageId: 150,
    },
  },
  {
    name: "Update Message Status",
    path: "/api/chat/message/status",
    method: "POST",
    description: "Mark message as SEEN/DELIVERED",
    body: {
      messageId: 10,
      status: "SEEN",
    },
  },
  {
    name: "Update Chat Status",
    path: "/api/chat/status/update",
    method: "POST",
    description: "Close or archive chat",
    body: {
      chatId: 1,
      status: "CLOSED",
    },
  },
  {
    name: "Get Chat Details",
    path: "/api/chat/details",
    method: "POST",
    description: "Get chat info with participants",
    body: {
      chatId: 1,
    },
  },
  {
    name: "Find Chat by Context",
    path: "/api/chat/find-by-context",
    method: "POST",
    description: "Find chat by appointment/admission",
    body: {
      consultationType: "OPD",
      appointmentId: 123,
      admissionId: null,
    },
  },
  {
    name: "Mark Messages as Seen",
    path: "/api/chat/messages/mark-seen",
    method: "POST",
    description: "Bulk mark all messages as seen",
    body: {
      chatId: 1,
    },
  },
];

export default function ApiTester() {
  const [selectedEndpoint, setSelectedEndpoint] = useState<ApiEndpoint>(API_ENDPOINTS[0]);
  const [requestBody, setRequestBody] = useState(JSON.stringify(API_ENDPOINTS[0].body, null, 2));
  const [response, setResponse] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showEncrypted, setShowEncrypted] = useState(false);
  const [encryptedRequest, setEncryptedRequest] = useState("");
  const [encryptedResponse, setEncryptedResponse] = useState("");
  
  // Custom endpoint states
  const [showCustomEndpoint, setShowCustomEndpoint] = useState(false);
  const [customEndpointName, setCustomEndpointName] = useState("");
  const [customEndpointPath, setCustomEndpointPath] = useState("");
  const [customEndpointMethod, setCustomEndpointMethod] = useState("POST");
  const [customEndpointBody, setCustomEndpointBody] = useState("{}");
  const [savedEndpoints, setSavedEndpoints] = useState<ApiEndpoint[]>([]);
  
  // Token & config states
  const [useCustomToken, setUseCustomToken] = useState(false);
  const [customToken, setCustomToken] = useState("");
  const [useCustomFingerprint, setUseCustomFingerprint] = useState(false);
  const [customFingerprint, setCustomFingerprint] = useState("");
  const [shouldEncrypt, setShouldEncrypt] = useState(true);
  const [shouldDecrypt, setShouldDecrypt] = useState(true);

  const defaultToken = getToken();
  const defaultFingerprint = getFingerprint();
  
  const token = useCustomToken ? customToken : defaultToken;
  const fingerprint = useCustomFingerprint ? customFingerprint : defaultFingerprint;

  const handleEndpointChange = (endpoint: ApiEndpoint) => {
    setSelectedEndpoint(endpoint);
    setRequestBody(JSON.stringify(endpoint.body, null, 2));
    setResponse(null);
    setError(null);
    setEncryptedRequest("");
    setEncryptedResponse("");
  };

  const saveCustomEndpoint = () => {
    try {
      const body = JSON.parse(customEndpointBody);
      const newEndpoint: ApiEndpoint = {
        name: customEndpointName,
        path: customEndpointPath,
        method: customEndpointMethod,
        description: "Custom endpoint",
        body: body,
      };
      
      setSavedEndpoints([...savedEndpoints, newEndpoint]);
      setShowCustomEndpoint(false);
      setCustomEndpointName("");
      setCustomEndpointPath("");
      setCustomEndpointBody("{}");
      handleEndpointChange(newEndpoint);
    } catch (err) {
      setError("Invalid JSON in custom endpoint body");
    }
  };

  const deleteCustomEndpoint = (index: number) => {
    setSavedEndpoints(savedEndpoints.filter((_, i) => i !== index));
  };

  const sendRequest = async () => {
    try {
      setLoading(true);
      setError(null);
      setResponse(null);

      const body = JSON.parse(requestBody);

      const result = await fetcher(
        {
          path: selectedEndpoint.path,
          shouldEncrypt: shouldEncrypt,
          shouldDecrypt: shouldDecrypt,
          shouldShowLoader: false,
        },
        {
          method: selectedEndpoint.method,
          json: body,
        //   headers: {
        //     ...(useCustomToken && { Authorization: `Bearer ${customToken}` }),
        //     ...(useCustomFingerprint && { fp: customFingerprint }),
        //   },
        }
      );

      setResponse(result);
    } catch (err: any) {
      setError(err.message || "Request failed");
      console.error("API Error:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatJson = () => {
    try {
      const parsed = JSON.parse(requestBody);
      setRequestBody(JSON.stringify(parsed, null, 2));
      setError(null);
    } catch (err) {
      setError("Invalid JSON");
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">API Tester</h1>
          <p className="text-gray-600">Test chat APIs with automatic encryption/decryption</p>
          
          {/* Token & Fingerprint Config */}
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-3">
            {/* Token */}
            <div>
              <div className="flex items-center gap-3 mb-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useCustomToken}
                    onChange={(e) => setUseCustomToken(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm font-semibold">Use Custom Token</span>
                </label>
              </div>
              {useCustomToken ? (
                <input
                  type="text"
                  value={customToken}
                  onChange={(e) => setCustomToken(e.target.value)}
                  placeholder="Paste custom token here..."
                  className="w-full px-3 py-2 border rounded-md text-xs font-mono focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <div className="text-xs font-mono text-gray-700 bg-white px-3 py-2 rounded border">
                  {defaultToken ? `${defaultToken.substring(0, 50)}...` : "Not found"}
                </div>
              )}
            </div>

            {/* Fingerprint */}
            <div>
              <div className="flex items-center gap-3 mb-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useCustomFingerprint}
                    onChange={(e) => setUseCustomFingerprint(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm font-semibold">Use Custom Fingerprint</span>
                </label>
              </div>
              {useCustomFingerprint ? (
                <input
                  type="text"
                  value={customFingerprint}
                  onChange={(e) => setCustomFingerprint(e.target.value)}
                  placeholder="Enter custom fingerprint..."
                  className="w-full px-3 py-2 border rounded-md text-xs font-mono focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <div className="text-xs font-mono text-gray-700 bg-white px-3 py-2 rounded border">
                  {defaultFingerprint}
                </div>
              )}
            </div>

            {/* Encryption/Decryption Toggle */}
            <div className="flex gap-4 pt-2 border-t">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shouldEncrypt}
                  onChange={(e) => setShouldEncrypt(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <span className="text-sm">Encrypt Request</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shouldDecrypt}
                  onChange={(e) => setShouldDecrypt(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <span className="text-sm">Decrypt Response</span>
              </label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-6">
          {/* Sidebar - Endpoints */}
          <div className="col-span-3">
            <div className="bg-white rounded-lg shadow p-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-gray-900">Endpoints</h2>
                <button
                  onClick={() => setShowCustomEndpoint(!showCustomEndpoint)}
                  className="px-2 py-1 bg-green-500 text-white rounded text-xs hover:bg-green-600"
                >
                  + Custom
                </button>
              </div>

              {/* Custom Endpoint Form */}
              {showCustomEndpoint && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg space-y-2">
                  <input
                    type="text"
                    placeholder="Endpoint Name"
                    value={customEndpointName}
                    onChange={(e) => setCustomEndpointName(e.target.value)}
                    className="w-full px-2 py-1 border rounded text-xs"
                  />
                  <input
                    type="text"
                    placeholder="/api/endpoint"
                    value={customEndpointPath}
                    onChange={(e) => setCustomEndpointPath(e.target.value)}
                    className="w-full px-2 py-1 border rounded text-xs font-mono"
                  />
                  <select
                    value={customEndpointMethod}
                    onChange={(e) => setCustomEndpointMethod(e.target.value)}
                    className="w-full px-2 py-1 border rounded text-xs"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="DELETE">DELETE</option>
                    <option value="PATCH">PATCH</option>
                  </select>
                  <textarea
                    placeholder='{"key": "value"}'
                    value={customEndpointBody}
                    onChange={(e) => setCustomEndpointBody(e.target.value)}
                    className="w-full px-2 py-1 border rounded text-xs font-mono"
                    rows={3}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={saveCustomEndpoint}
                      className="flex-1 px-2 py-1 bg-green-500 text-white rounded text-xs hover:bg-green-600"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setShowCustomEndpoint(false)}
                      className="px-2 py-1 bg-gray-300 text-gray-700 rounded text-xs hover:bg-gray-400"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Saved Custom Endpoints */}
              {savedEndpoints.length > 0 && (
                <div className="mb-4">
                  <h3 className="text-xs font-semibold text-gray-600 mb-2">Custom Endpoints</h3>
                  <div className="space-y-2">
                    {savedEndpoints.map((endpoint, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between gap-2"
                      >
                        <button
                          onClick={() => handleEndpointChange(endpoint)}
                          className={`flex-1 text-left px-3 py-2 rounded-md text-sm transition-colors ${
                            selectedEndpoint.name === endpoint.name
                              ? "bg-green-500 text-white"
                              : "bg-green-50 text-gray-700 hover:bg-green-100"
                          }`}
                        >
                          {endpoint.name}
                        </button>
                        <button
                          onClick={() => deleteCustomEndpoint(index)}
                          className="px-2 py-1 text-red-500 hover:bg-red-50 rounded text-xs"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="border-b my-3"></div>
                </div>
              )}

              {/* Default Endpoints */}
              <h3 className="text-xs font-semibold text-gray-600 mb-2">Default Endpoints</h3>
              <div className="space-y-2">
                {API_ENDPOINTS.map((endpoint, index) => (
                  <button
                    key={index}
                    onClick={() => handleEndpointChange(endpoint)}
                    className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                      selectedEndpoint.name === endpoint.name
                        ? "bg-blue-500 text-white"
                        : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    {endpoint.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="col-span-9 space-y-6">
            {/* Request Section */}
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-lg font-semibold text-gray-900">Request</h2>
                  <button
                    onClick={formatJson}
                    className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded text-sm"
                  >
                    Format JSON
                  </button>
                </div>
                <p className="text-sm text-gray-600">{selectedEndpoint.description}</p>
              </div>

              <div className="p-4">
                {/* URL */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Endpoint URL
                  </label>
                  <div className="flex gap-2">
                    <span className="px-3 py-2 bg-green-500 text-white rounded-md text-sm font-semibold">
                      {selectedEndpoint.method}
                    </span>
                    <input
                      type="text"
                      value={selectedEndpoint.path}
                      readOnly
                      className="flex-1 px-4 py-2 border rounded-md bg-gray-50 text-sm font-mono"
                    />
                  </div>
                </div>

                {/* Request Body */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Request Body (JSON)
                  </label>
                  <textarea
                    value={requestBody}
                    onChange={(e) => setRequestBody(e.target.value)}
                    className="w-full h-64 px-4 py-3 border rounded-md font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter JSON body..."
                  />
                </div>

                {/* Actions */}
                <div className="mt-4 flex gap-3">
                  <button
                    onClick={sendRequest}
                    disabled={loading}
                    className="px-6 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed font-medium"
                  >
                    {loading ? "Sending..." : "Send Request"}
                  </button>
                  <button
                    onClick={() => copyToClipboard(requestBody)}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-md text-sm"
                  >
                    Copy Request
                  </button>
                </div>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <svg
                    className="w-5 h-5 text-red-500 mt-0.5"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <div>
                    <h3 className="font-semibold text-red-900">Error</h3>
                    <p className="text-sm text-red-700 mt-1">{error}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Response Section */}
            {response && (
              <div className="bg-white rounded-lg shadow">
                <div className="p-4 border-b flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">Response</h2>
                  <div className="flex gap-2">
                    <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                      Success
                    </span>
                    <button
                      onClick={() => copyToClipboard(JSON.stringify(response, null, 2))}
                      className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded text-sm"
                    >
                      Copy Response
                    </button>
                  </div>
                </div>

                <div className="p-4">
                  <div className="bg-gray-900 rounded-lg p-4 overflow-auto">
                    <pre className="text-green-400 text-sm font-mono whitespace-pre-wrap">
                      {JSON.stringify(response, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>
            )}

            {/* Info Panel */}
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-6">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <svg
                  className="w-5 h-5 text-blue-500"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                    clipRule="evenodd"
                  />
                </svg>
                Features
              </h3>
              <ul className="space-y-2 text-sm text-gray-700">
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 mt-1">✓</span>
                  <span>
                    <strong>Auto Encryption/Decryption:</strong> Toggle on/off as needed
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 mt-1">✓</span>
                  <span>
                    <strong>Custom Token:</strong> Test with different user tokens
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 mt-1">✓</span>
                  <span>
                    <strong>Custom Endpoints:</strong> Add and save your own API endpoints
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 mt-1">✓</span>
                  <span>
                    <strong>Edit Anything:</strong> Modify request body, path, method on the fly
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 mt-1">✓</span>
                  <span>
                    <strong>No Postman Needed:</strong> All testing in your app with real auth
                  </span>
                </li>
              </ul>
            </div>

            {/* Quick Tips */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h4 className="font-semibold text-yellow-900 mb-2">💡 Quick Tips</h4>
              <ul className="text-sm text-yellow-800 space-y-1">
                <li>• Use default token for logged-in user testing</li>
                <li>• Switch to custom token to test as different users</li>
                <li>• Turn off encryption to test with raw JSON</li>
                <li>• Save custom endpoints for your own APIs</li>
                <li>• Edit request bodies to test edge cases</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}