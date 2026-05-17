import {
  useState,
  useEffect,
  useMemo
} from "react";

import {
  useParams,
  useNavigate
} from "react-router-dom";

import {
  MapPin,
  Star,
  Phone,
  ArrowLeft,
  CheckCircle2,
  MessageSquare,
  Loader2,
  ImageOff
} from "lucide-react";

import {
  LoadScript,
  Autocomplete
} from "@react-google-maps/api";

import { toast } from "sonner";

import { api } from "../services/api";

import { useAuth } from "../context/AuthContext";



// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

interface Worker {
  id: number;
  name: string;
  phone: string;
  skillName: string;
  wage: number;
  location: string;
  description?: string;
  imageUrl?: string;
  rating?: number;
  isAvailable?: number;
}

interface WorkPhoto {
  id: number;
  imageUrl: string;
}



// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────

export default function WorkerProfile() {

  const { id } = useParams();

  const navigate = useNavigate();

  const { user } = useAuth();



  // ─────────────────────────────
  // STATE
  // ─────────────────────────────

  const [worker, setWorker] =
    useState<Worker | null>(null);

  const [photos, setPhotos] =
    useState<WorkPhoto[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [submitting, setSubmitting] =
    useState(false);

  const [showRequestForm,
    setShowRequestForm] =
    useState(false);

  const [description,
    setDescription] =
    useState("");

  const [location,
    setLocation] =
    useState("");

  const [scheduledDate,
    setScheduledDate] =
    useState("");

  const [autocomplete,
    setAutocomplete] =
    useState<any>(null);



  // ─────────────────────────────
  // PROFILE IMAGE CHECK
  // ─────────────────────────────

  const hasProfileImage =
    useMemo(() => {

      return !!(
        worker?.imageUrl &&
        worker.imageUrl.trim() !== ""
      );

    }, [worker]);



  // ─────────────────────────────
  // FETCH DATA
  // ─────────────────────────────

  useEffect(() => {

    async function fetchWorker() {

      try {

        setLoading(true);



        const workerData =
          await api.get<Worker>(
            `/workers/${id}`
          );



        setWorker(workerData);



        const photoData =
          await api.get<WorkPhoto[]>(
            `/work-photos/${id}`
          );



        setPhotos(
          Array.isArray(photoData)
            ? photoData
            : []
        );

      } catch (err: any) {

        toast.error(
          err?.message ||
          "Failed to load worker profile."
        );

      } finally {

        setLoading(false);
      }
    }



    if (id) {
      fetchWorker();
    }

  }, [id]);



  // ─────────────────────────────
  // SEND REQUEST
  // ─────────────────────────────

  const sendRequest = async () => {

    if (!user) {

      toast.error(
        "Please login first."
      );

      navigate("/login");

      return;
    }



    if (
      !description.trim() ||
      !location.trim() ||
      !scheduledDate
    ) {

      toast.error(
        "Please fill all fields."
      );

      return;
    }



    try {

      setSubmitting(true);



      await api.post(

        "/job-requests",

        {
          workerId: worker?.id,
          service: worker?.skillName,
          description,
          location,
          scheduledDate
        },

        user.token
      );



      toast.success(
        "Request sent successfully."
      );



      setDescription("");
      setLocation("");
      setScheduledDate("");

      setShowRequestForm(false);

    } catch (err: any) {

      toast.error(
        err?.message ||
        "Failed to send request."
      );

    } finally {

      setSubmitting(false);
    }
  };



  // ─────────────────────────────
  // LOADING
  // ─────────────────────────────

  if (loading) {

    return (

      <div className="min-h-screen flex items-center justify-center">

        <div className="flex flex-col items-center gap-4">

          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />

          <p className="text-slate-500">
            Loading worker profile...
          </p>

        </div>

      </div>
    );
  }



  // ─────────────────────────────
  // NOT FOUND
  // ─────────────────────────────

  if (!worker) {

    return (

      <div className="min-h-screen flex items-center justify-center p-6">

        <div className="card-glass p-10 text-center max-w-md">

          <h2 className="text-2xl font-bold text-slate-800 mb-3">
            Worker Not Found
          </h2>

          <button
            onClick={() => navigate("/")}

            className="btn-primary px-6 py-3"
          >
            Back to Home
          </button>

        </div>

      </div>
    );
  }



  // ─────────────────────────────
  // UI
  // ─────────────────────────────

  return (

    <LoadScript
      googleMapsApiKey={
        import.meta.env
          .VITE_GOOGLE_MAPS_API_KEY
      }
      libraries={["places"]}
    >

      <div className="pb-24 min-h-screen">



        {/* HERO */}

        <div
          className="
            relative
            h-[380px]
            overflow-hidden
          "
          style={{
            background:
              "linear-gradient(135deg, oklch(0.28 0.15 258), oklch(0.35 0.18 230), oklch(0.30 0.15 200))"
          }}
        >



          {/* COVER IMAGE */}

          {hasProfileImage && (

            <img
              src={worker.imageUrl}
              alt={worker.name}

              className="
                absolute
                inset-0
                w-full
                h-full
                object-cover
                opacity-30
              "
            />

          )}



          {/* OVERLAY */}

          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, oklch(0.18 0.08 258 / 95%), transparent)"
            }}
          />



          {/* BACK */}

          <button
            onClick={() => navigate(-1)}

            className="
              absolute
              top-6
              left-6
              z-20
              w-11
              h-11
              flex
              items-center
              justify-center
              rounded-full
              text-white
            "
            style={{
              background:
                "oklch(1 0 0 / 15%)",

              backdropFilter:
                "blur(20px)"
            }}
          >

            <ArrowLeft className="w-5 h-5" />

          </button>



          {/* CONTENT */}

          <div
            className="
              absolute
              bottom-0
              left-0
              right-0
              px-6
              pb-8
            "
          >

            <div className="max-w-6xl mx-auto">

              <div className="flex flex-col md:flex-row md:items-end gap-6">



                {/* PROFILE IMAGE */}

                {hasProfileImage ? (

                  <img
                    src={worker.imageUrl}
                    alt={worker.name}

                    className="
                      w-36
                      h-36
                      rounded-full
                      object-cover
                      border-4
                      border-white
                      shadow-2xl
                    "
                  />

                ) : (

                  <div
                    className="
                      w-36
                      h-36
                      rounded-full
                      border-4
                      border-white
                      shadow-2xl
                      flex
                      items-center
                      justify-center
                      text-white
                      text-5xl
                      font-bold
                      uppercase
                    "
                    style={{
                      background:
                        "linear-gradient(135deg, oklch(0.52 0.20 258), oklch(0.58 0.20 195))"
                    }}
                  >

                    {worker.name.charAt(0)}

                  </div>

                )}



                {/* DETAILS */}

                <div className="flex-1">

                  <div className="flex flex-wrap items-center gap-2 mb-3">

                    <span className="tag-indigo text-white border-indigo-400/40">

                      {worker.skillName}

                    </span>



                    {worker.isAvailable ? (

                      <span
                        className="
                          flex
                          items-center
                          gap-1
                          px-3
                          py-1
                          rounded-full
                          text-[11px]
                          font-bold
                          text-white
                          bg-green-500/50
                        "
                      >

                        <CheckCircle2 className="w-3 h-3" />

                        Available

                      </span>

                    ) : (

                      <span
                        className="
                          px-3
                          py-1
                          rounded-full
                          text-[11px]
                          font-bold
                          text-white
                          bg-white/10
                        "
                      >

                        Busy

                      </span>

                    )}

                  </div>



                  <h1 className="text-4xl font-extrabold text-white">

                    {worker.name}

                  </h1>



                  <div className="flex flex-wrap items-center gap-4 mt-4">

                    <div
                      className="
                        flex
                        items-center
                        gap-1.5
                        px-3
                        py-1.5
                        rounded-lg
                        bg-white/10
                      "
                    >

                      <Star
                        className="
                          w-4
                          h-4
                          fill-amber-400
                          text-amber-400
                        "
                      />

                      <span className="text-white font-bold text-sm">

                        {worker.rating
                          ? worker.rating.toFixed(1)
                          : "New"}

                      </span>

                    </div>



                    <div className="flex items-center gap-1.5 text-slate-200 text-sm">

                      <MapPin className="w-4 h-4 text-indigo-300" />

                      {worker.location}

                    </div>



                    <div className="text-white font-bold text-lg">

                      ₹{worker.wage}

                      <span className="text-sm font-normal text-slate-300">

                        /day

                      </span>

                    </div>

                  </div>

                </div>

              </div>

            </div>

          </div>

        </div>



        {/* MAIN CONTENT */}

        <div
          className="
            max-w-6xl
            mx-auto
            px-4
            md:px-6
            py-8
            grid
            grid-cols-1
            lg:grid-cols-3
            gap-6
          "
        >



          {/* LEFT */}

          <div className="lg:col-span-2 space-y-6">



            {/* ABOUT */}

            <div className="card-glass p-6">

              <h2
                className="
                  text-xs
                  font-bold
                  uppercase
                  tracking-[0.2em]
                  mb-4
                "
                style={{
                  color:
                    "oklch(0.52 0.20 258)"
                }}
              >

                About Worker

              </h2>



              <p className="text-slate-600 leading-relaxed">

                {worker.description ||

                  `Hi, I'm ${worker.name}. I work as a ${worker.skillName} and provide reliable service in ${worker.location}.`}

              </p>

            </div>



            {/* GALLERY */}

            <div className="card-glass p-6">

              <h2
                className="
                  text-xs
                  font-bold
                  uppercase
                  tracking-[0.2em]
                  mb-5
                "
                style={{
                  color:
                    "oklch(0.52 0.20 258)"
                }}
              >

                Work Gallery

              </h2>



              {photos.length > 0 ? (

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">

                  {photos.map((photo) => (

                    <img
                      key={photo.id}
                      src={photo.imageUrl}
                      alt="Work"

                      className="
                        w-full
                        h-44
                        object-cover
                        rounded-2xl
                        border
                        border-black/5
                        shadow-sm
                      "
                    />

                  ))}

                </div>

              ) : (

                <div
                  className="
                    flex
                    flex-col
                    items-center
                    justify-center
                    py-12
                    text-center
                  "
                >

                  <ImageOff className="w-10 h-10 text-slate-400 mb-3" />

                  <p className="text-slate-500">
                    No work photos uploaded yet.
                  </p>

                </div>

              )}

            </div>

          </div>



          {/* RIGHT SIDEBAR */}

          <div className="space-y-5">

            <div
              className="
                card-glass
                p-6
                sticky
                top-24
              "
              style={{
                background:
                  "linear-gradient(135deg, oklch(0.30 0.16 258 / 95%), oklch(0.25 0.14 240 / 95%))"
              }}
            >

              <h3 className="text-lg font-bold text-white mb-1">

                Book Service

              </h3>



              <p className="text-sm text-white/60 mb-6">

                Connect with {worker.name.split(" ")[0]} instantly.

              </p>



              <div className="space-y-3">

                {/* CALL */}

                <button
                  onClick={() => {
                    window.location.href =
                      `tel:${worker.phone}`;
                  }}

                  className="
                    w-full
                    py-3
                    flex
                    items-center
                    justify-center
                    gap-2
                    rounded-xl
                    text-indigo-900
                    font-bold
                    text-sm
                    bg-white
                    hover:scale-[1.02]
                    transition-all
                  "
                >

                  <Phone className="w-4 h-4 fill-current" />

                  Contact Worker

                </button>



                {/* REQUEST */}

                <button
                  onClick={() =>
                    setShowRequestForm(
                      !showRequestForm
                    )
                  }

                  className="
                    w-full
                    py-3
                    flex
                    items-center
                    justify-center
                    gap-2
                    rounded-xl
                    text-white
                    font-semibold
                    text-sm
                    bg-white/10
                    border
                    border-white/20
                    hover:bg-white/15
                    transition-all
                  "
                >

                  <MessageSquare className="w-4 h-4" />

                  Request Service

                </button>

              </div>



              {/* REQUEST FORM */}

              {showRequestForm && (

                <div className="mt-5 space-y-4">

                  <textarea
                    placeholder="Describe your issue"

                    value={description}

                    onChange={(e) =>
                      setDescription(
                        e.target.value
                      )
                    }

                    className="
                      w-full
                      rounded-xl
                      border
                      border-white/20
                      bg-white/10
                      px-4
                      py-3
                      text-white
                      placeholder:text-white/50
                      outline-none
                      min-h-[120px]
                    "
                  />



                  <Autocomplete
                    onLoad={(auto) =>
                      setAutocomplete(auto)
                    }

                    onPlaceChanged={() => {

                      if (autocomplete) {

                        const place =
                          autocomplete.getPlace();

                        setLocation(
                          place.formatted_address || ""
                        );
                      }
                    }}
                  >

                    <input
                      type="text"

                      placeholder="Search service location"

                      value={location}

                      onChange={(e) =>
                        setLocation(
                          e.target.value
                        )
                      }

                      className="
                        w-full
                        rounded-xl
                        border
                        border-white/20
                        bg-white/10
                        px-4
                        py-3
                        text-white
                        placeholder:text-white/50
                        outline-none
                      "
                    />

                  </Autocomplete>



                  <input
                    type="date"

                    min={
                      new Date()
                        .toISOString()
                        .split("T")[0]
                    }

                    value={scheduledDate}

                    onChange={(e) =>
                      setScheduledDate(
                        e.target.value
                      )
                    }

                    className="
                      w-full
                      rounded-xl
                      border
                      border-white/20
                      bg-white/10
                      px-4
                      py-3
                      text-white
                      outline-none
                    "
                  />



                  <button
                    onClick={sendRequest}

                    disabled={submitting}

                    className="
                      btn-primary
                      h-12
                      w-full
                      flex
                      items-center
                      justify-center
                      gap-2
                    "
                  >

                    {submitting ? (

                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Sending...
                      </>

                    ) : (

                      "Send Request"

                    )}

                  </button>

                </div>

              )}



              <p
                className="
                  text-[10px]
                  text-white/40
                  text-center
                  mt-6
                  uppercase
                  tracking-widest
                "
              >

                Verified {worker.skillName}

              </p>

            </div>

          </div>

        </div>

      </div>

    </LoadScript>
  );
}