import { Link } from "react-router-dom";

import {
  useEffect,
  useMemo,
  useState
} from "react";

import { useAuth } from "../context/AuthContext";

import { api } from "../services/api";

import {
  Briefcase,
  IndianRupee,
  Clock,
  Star,
  Loader2,
  Upload,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

import { toast } from "sonner";



// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

interface JobRequest {
  id: number;
  service: string;
  customerName: string;
  location: string;
  description: string;
  scheduledDate: string;
  status: "pending" | "completed";
  amount?: number;
}

interface Worker {
  id: number;
  name: string;
  wage: number;
  isAvailable: boolean;
}



// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────

export default function WorkerDashboard() {

  const { user } = useAuth();



  const [requests,
    setRequests] =
    useState<JobRequest[]>([]);

  const [worker,
    setWorker] =
    useState<Worker | null>(null);

  const [loading,
    setLoading] =
    useState(true);

  const [uploading,
    setUploading] =
    useState(false);

  const [availabilityLoading,
    setAvailabilityLoading] =
    useState(false);

  const [completingJobId,
    setCompletingJobId] =
    useState<number | null>(null);

  const [extraCharges,
    setExtraCharges] =
    useState<Record<number, number>>({});



  // ───────────────────────────
  // FETCH DASHBOARD DATA
  // ───────────────────────────

  useEffect(() => {

    let mounted = true;



    async function fetchDashboard() {

      try {

        const [
          requestData,
          workerData
        ] = await Promise.all([

          api.get<JobRequest[]>(
            "/job-requests/worker",
            user?.token
          ),

          api.get<Worker>(
            "/workers/me",
            user?.token
          )
        ]);



        if (!mounted) return;



        setRequests(requestData || []);
        setWorker(workerData);

      } catch {

        toast.error(
          "Failed to load dashboard."
        );

      } finally {

        if (mounted) {

          setLoading(false);
        }
      }
    }



    fetchDashboard();



    return () => {
      mounted = false;
    };

  }, [user]);



  // ───────────────────────────
  // TODAY FILTERS
  // ───────────────────────────

  const today =
    new Date()
      .toISOString()
      .split("T")[0];



  const todayRequests =
    useMemo(() => {

      return requests.filter(
        (job) =>
          job.scheduledDate === today
      );

    }, [requests, today]);



  const todayCompletedJobs =
    useMemo(() => {

      return todayRequests.filter(
        (job) =>
          job.status === "completed"
      );

    }, [todayRequests]);



  const todayPendingJobs =
    useMemo(() => {

      return todayRequests.filter(
        (job) =>
          job.status === "pending"
      );

    }, [todayRequests]);



  const todayEarnings =
    useMemo(() => {

      return todayCompletedJobs.reduce(
        (sum, job) =>
          sum + (job.amount || 0),
        0
      );

    }, [todayCompletedJobs]);



  // ───────────────────────────
  // TOGGLE AVAILABILITY
  // ───────────────────────────

  const toggleAvailability =
    async () => {

      if (!worker) return;



      const previous =
        worker.isAvailable;

      const updated =
        !previous;



      try {

        setAvailabilityLoading(true);



        setWorker({
          ...worker,
          isAvailable: updated
        });



        await api.patch(
          "/workers/availability",
          {
            isAvailable: updated
          },
          user?.token
        );



        toast.success(
          updated
            ? "You are now available."
            : "You are now unavailable."
        );

      } catch {

        setWorker({
          ...worker,
          isAvailable: previous
        });

        toast.error(
          "Failed to update availability."
        );

      } finally {

        setAvailabilityLoading(false);
      }
    };



  // ───────────────────────────
  // COMPLETE JOB
  // ───────────────────────────

  const completeJob =
    async (
      jobId: number,
      totalAmount: number
    ) => {

      try {

        setCompletingJobId(jobId);



        await api.patch(

          `/job-requests/${jobId}/complete`,

          {
            amount: totalAmount
          },

          user?.token
        );



        setRequests((prev) =>
          prev.map((job) =>
            job.id === jobId
              ? {
                  ...job,
                  status: "completed",
                  amount: totalAmount
                }
              : job
          )
        );



        toast.success(
          "Work completed successfully."
        );

      } catch {

        toast.error(
          "Failed to complete work."
        );

      } finally {

        setCompletingJobId(null);
      }
    };



  // ───────────────────────────
  // UPLOAD WORK PHOTO
  // ───────────────────────────

  const uploadPhoto =
    async (
      e: React.ChangeEvent<HTMLInputElement>
    ) => {

      const file =
        e.target.files?.[0];

      if (!file) return;



      const validTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
      ];



      if (
        !validTypes.includes(file.type)
      ) {

        toast.error(
          "Only JPG, PNG, WEBP allowed."
        );

        return;
      }



      if (
        file.size > 5 * 1024 * 1024
      ) {

        toast.error(
          "Image must be under 5MB."
        );

        return;
      }



      try {

        setUploading(true);



        const formData =
          new FormData();

        formData.append(
          "photo",
          file
        );



        const res = await fetch(

          "http://localhost:3000/api/work-photos",

          {
            method: "POST",

            headers: {
              Authorization:
                `Bearer ${user?.token}`
            },

            body: formData
          }
        );



        if (!res.ok) {

          throw new Error();
        }



        toast.success(
          "Photo uploaded successfully."
        );

      } catch {

        toast.error(
          "Upload failed."
        );

      } finally {

        setUploading(false);

        e.target.value = "";
      }
    };



  // ───────────────────────────
  // LOADING
  // ───────────────────────────

  if (loading) {

    return (

      <div className="flex items-center justify-center min-h-[60vh]">

        <div className="flex flex-col items-center gap-4">

          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />

          <p className="text-slate-500">

            Loading dashboard...

          </p>

        </div>

      </div>
    );
  }



  // ───────────────────────────
  // UI
  // ───────────────────────────

  return (

    <div className="p-4 md:p-8 space-y-6 animate-fade-up">



      {/* GREETING */}

      <div className="card-glass p-6">

        <h1 className="text-3xl font-bold text-slate-800">

          Welcome back,
          {" "}
          {worker?.name || "Worker"} 👋

        </h1>



        <p className="text-slate-500 mt-2">

          Here's your work summary for today.

        </p>

      </div>



      {/* STATS */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

        <StatCard
          icon={<Briefcase className="w-5 h-5" />}
          title="Jobs Done"
          value={todayCompletedJobs.length.toString()}
        />



        <StatCard
          icon={<IndianRupee className="w-5 h-5" />}
          title="Today's Earnings"
          value={`₹${todayEarnings}`}
        />



        <StatCard
          icon={<Clock className="w-5 h-5" />}
          title="Pending Requests"
          value={todayPendingJobs.length.toString()}
        />



        <StatCard
          icon={<Star className="w-5 h-5" />}
          title="Rating"
          value="New"
        />

      </div>



      {/* AVAILABILITY */}

      <div className="card-glass p-5 flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">

        <div>

          <h2 className="font-bold text-slate-800">

            Availability Status

          </h2>



          <p className="text-sm text-slate-500 mt-1">

            {worker?.isAvailable

              ? "Customers can book you."

              : "You are hidden from bookings."}

          </p>

        </div>



        <button
          onClick={toggleAvailability}
          disabled={availabilityLoading}

          className={`
            flex
            items-center
            justify-center
            gap-2
            px-5
            py-3
            rounded-xl
            font-semibold
            transition-all

            ${
              worker?.isAvailable
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
            }
          `}
        >

          {availabilityLoading ? (

            <Loader2 className="w-4 h-4 animate-spin" />

          ) : (

            <div
              className={`
                w-3
                h-3
                rounded-full

                ${
                  worker?.isAvailable
                    ? "bg-green-500"
                    : "bg-red-500"
                }
              `}
            />

          )}

          {worker?.isAvailable
            ? "Available"
            : "Unavailable"}

        </button>

      </div>



      {/* TODAY SCHEDULE */}

      <div className="card-glass p-6">

        <div className="flex items-center justify-between mb-6">

          <h2 className="text-xl font-bold text-slate-800">

            Today's Schedule

          </h2>



          <span className="text-sm text-slate-500">

            {todayRequests.length}
            {" "}
            bookings today

          </span>

        </div>



        {todayRequests.length === 0 ? (

          <div className="text-center py-14">

            <Clock className="w-12 h-12 mx-auto text-slate-300 mb-4" />



            <h3 className="text-lg font-semibold text-slate-700">

              No bookings today

            </h3>



            <p className="text-slate-500 mt-1">

              Relax. New requests will appear here.

            </p>

          </div>

        ) : (

          <div className="space-y-4">

            {todayRequests.map((job) => {

              const extra =
                extraCharges[job.id] || 0;

              const total =
                (worker?.wage || 0) + extra;



              return (

                <div
                  key={job.id}

                  className="
                    rounded-2xl
                    p-5
                    border
                    border-black/5
                    bg-white/40
                  "
                >

                  <div className="flex flex-col lg:flex-row gap-6 justify-between">

                    {/* LEFT */}

                    <div className="flex-1">

                      <h3 className="text-lg font-bold text-slate-800">

                        {job.service}

                      </h3>



                      <p className="text-sm text-slate-500 mt-1">

                        Customer:
                        {" "}
                        {job.customerName}

                      </p>



                      <p className="text-sm text-slate-500 mt-1">

                        {job.location}

                      </p>



                      <p className="text-sm text-slate-500 mt-3 leading-relaxed">

                        {job.description}

                      </p>



                      <p className="text-xs text-indigo-600 mt-4">

                        {job.scheduledDate}

                      </p>



                      {job.status !== "completed" && (

                        <div className="mt-5 space-y-3">

                          <div className="text-sm text-slate-600">

                            Base Charge:
                            {" "}
                            <span className="font-bold">

                              ₹{worker?.wage || 0}

                            </span>

                          </div>



                          <input
                            type="number"

                            min={0}

                            placeholder="Additional charges"

                            value={
                              extraCharges[job.id] || ""
                            }

                            onChange={(e) =>
                              setExtraCharges({
                                ...extraCharges,
                                [job.id]:
                                  Number(e.target.value)
                              })
                            }

                            className="
                              input-glass
                              h-12
                              w-full
                            "
                          />



                          <div className="text-sm font-semibold text-slate-700">

                            Total:
                            {" "}
                            ₹{total}

                          </div>



                          <button
                            onClick={() =>
                              completeJob(
                                job.id,
                                total
                              )
                            }

                            disabled={
                              completingJobId ===
                              job.id
                            }

                            className="
                              px-5
                              py-3
                              rounded-xl
                              bg-green-600
                              hover:bg-green-700
                              text-white
                              text-sm
                              font-semibold
                              transition-all
                              flex
                              items-center
                              gap-2
                            "
                          >

                            {completingJobId ===
                            job.id ? (

                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Completing...
                              </>

                            ) : (

                              <>
                                <CheckCircle2 className="w-4 h-4" />
                                Complete Work
                              </>

                            )}

                          </button>

                        </div>

                      )}

                    </div>



                    {/* STATUS */}

                    <div>

                      <span
                        className={`
                          px-3
                          py-1
                          rounded-full
                          text-xs
                          font-semibold

                          ${
                            job.status === "completed"
                              ? "bg-green-100 text-green-700"
                              : "bg-yellow-100 text-yellow-700"
                          }
                        `}
                      >

                        {job.status}

                      </span>

                    </div>

                  </div>

                </div>
              );
            })}

          </div>

        )}

      </div>



      {/* QUICK ACTIONS */}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <Link to="/onboarding">

          <button className="btn-primary w-full h-14">

            Edit Work Profile

          </button>

        </Link>



        <button className="btn-glass h-14 font-semibold">

          View Reviews

        </button>



        <label
          className="
            btn-glass
            h-14
            font-semibold
            flex
            items-center
            justify-center
            gap-2
            cursor-pointer
          "
        >

          {uploading ? (

            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Uploading...
            </>

          ) : (

            <>
              <Upload className="w-4 h-4" />
              Upload Work Photos
            </>

          )}

          <input
            type="file"
            accept="image/*"
            hidden
            onChange={uploadPhoto}
          />

        </label>

      </div>

    </div>
  );
}



// ─────────────────────────────────────────────
// STAT CARD
// ─────────────────────────────────────────────

function StatCard({
  icon,
  title,
  value
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
}) {

  return (

    <div className="card-glass p-5">

      <div className="flex items-center justify-between mb-4">

        <div
          className="
            w-11
            h-11
            rounded-xl
            flex
            items-center
            justify-center
            text-indigo-600
          "
          style={{
            background:
              "oklch(0.52 0.20 258 / 10%)"
          }}
        >

          {icon}

        </div>

      </div>



      <p className="text-sm text-slate-500">

        {title}

      </p>



      <h3 className="text-2xl font-bold text-slate-800 mt-1">

        {value}

      </h3>

    </div>
  );
}