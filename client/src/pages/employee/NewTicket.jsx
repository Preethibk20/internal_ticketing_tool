import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { SparklesIcon, Loader2Icon } from "lucide-react";
import api from "../../api/axios";
import { useDebounce } from "../../hooks/useDebounce";
import SimilarTicketsPanel from "../../components/tickets/SimilarTicketsPanel";

const schema = z.object({
  title: z.string().min(3, "Title too short").max(200),
  description: z.string().min(30, "Description must be at least 30 characters"),
  category: z.enum(["IT", "HR", "FINANCE", "ADMIN"]),
  urgency: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
});

export default function NewTicket() {
  const navigate = useNavigate();
  const [aiCategory, setAiCategory] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [similarTickets, setSimilarTickets] = useState([]);
  const [submitError, setSubmitError] = useState("");
  const [hasManuallySelected, setHasManuallySelected] = useState(false);

  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { urgency: "LOW", category: "IT" },
  });

  const description = watch("description");
  const debouncedDesc = useDebounce(description, 900);

  // Auto-fetch similar tickets and auto-categorize when description is long enough
  useEffect(() => {
    if (!debouncedDesc || debouncedDesc.length < 40) {
      setSimilarTickets([]);
      setAiCategory(null);
      return;
    }

    // 1. Fetch similar tickets
    api.get(`/ai/similar?q=${encodeURIComponent(debouncedDesc)}`)
      .then(({ data }) => setSimilarTickets(data.data.results || []))
      .catch(() => {});

    // 2. Auto-detect category if user hasn't explicitly selected one
    if (!hasManuallySelected) {
      setAiLoading(true);
      api.post("/ai/categorize", { description: debouncedDesc })
        .then(({ data }) => {
          if (data.data) {
            setAiCategory(data.data);
            setValue("category", data.data.category);
          }
        })
        .catch(() => {})
        .finally(() => setAiLoading(false));
    }
  }, [debouncedDesc, hasManuallySelected, setValue]);

  async function autoDetect() {
    const desc = watch("description");
    if (!desc || desc.length < 20) return;
    setAiLoading(true);
    try {
      const { data } = await api.post("/ai/categorize", { description: desc });
      setAiCategory(data.data);
      setValue("category", data.data.category);
      setHasManuallySelected(false); // Reset manual selection so future edits auto-detect
    } catch { } finally { setAiLoading(false); }
  }

  function acceptAiCategory() {
    if (aiCategory) { setValue("category", aiCategory.category); setAiCategory(null); }
  }

  async function onSubmit(data) {
    setSubmitError("");
    try {
      const payload = { ...data, aiSuggestedCategory: aiCategory?.category, aiCategoryConfidence: aiCategory?.confidence };
      const { data: res } = await api.post("/tickets", payload);
      navigate(`/tickets/${res.data.id}`);
    } catch (err) { setSubmitError(err.response?.data?.error || "Failed to create ticket"); }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-xl font-bold text-gray-900 mb-6">Raise a support ticket</h2>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div>
          <label className="text-sm font-medium text-gray-700 block mb-1">Title</label>
          <input {...register("title")} placeholder="Brief summary of the issue"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title.message}</p>}
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 block mb-1">Description</label>
          <textarea {...register("description")} rows={5} placeholder="Describe your issue in detail (min 30 characters)..."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none" />
          {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description.message}</p>}
        </div>

        <SimilarTicketsPanel results={similarTickets} />

        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sm font-medium text-gray-700">Category</label>
              <button type="button" onClick={autoDetect} disabled={aiLoading}
                className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 disabled:opacity-50">
                {aiLoading ? <Loader2Icon size={11} className="animate-spin" /> : <SparklesIcon size={11} />}
                Auto-detect
              </button>
            </div>
            <select {...register("category", { onChange: () => setHasManuallySelected(true) })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
              {["IT", "HR", "FINANCE", "ADMIN"].map((c) => <option key={c}>{c}</option>)}
            </select>
            {aiCategory && (
              <div className="mt-1.5 flex flex-col gap-0.5 bg-indigo-50 border border-indigo-200 rounded-md px-2.5 py-1.5">
                <div className="flex items-center gap-1.5">
                  <SparklesIcon size={12} className="text-indigo-600 animate-pulse" />
                  <span className="text-xs text-indigo-700">
                    {hasManuallySelected ? "AI originally suggested: " : "AI auto-selected: "}
                    <strong>{aiCategory.category}</strong> ({Math.round(aiCategory.confidence * 100)}% confident)
                  </span>
                </div>
                {aiCategory.reasoning && (
                  <p className="text-[10px] text-indigo-500 pl-4">{aiCategory.reasoning}</p>
                )}
              </div>
            )}
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">Urgency</label>
            <select {...register("urgency")} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
              {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((u) => <option key={u}>{u}</option>)}
            </select>
          </div>
        </div>

        {submitError && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{submitError}</p>}
        <button type="submit" disabled={isSubmitting}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 rounded-lg text-sm transition-colors disabled:opacity-50">
          {isSubmitting ? "Submitting..." : "Submit ticket"}
        </button>
      </form>
    </div>
  );
}
