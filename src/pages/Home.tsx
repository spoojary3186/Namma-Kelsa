import {
  useState,
  useEffect,
  useMemo
} from "react";

import {
  Navigate,
  Link
} from "react-router-dom";

import {
  Search,
  MapPin,
  Star,
  Hammer,
  Loader2,
  RefreshCcw,
  Users
} from "lucide-react";

import { toast } from "sonner";

import { useAuth } from "../context/AuthContext";

import { api } from "../services/api";



// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

interface Worker {

  id: number;

  name: string;

  skillName: string;

  location: string;

  wage: number;

  rating?: number;

  isAvailable?: boolean;

  imageUrl?: string;
}



interface Skill {

  id: number;

  name: string;
}



// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────

export default function Home() {

  const { user } = useAuth();



  // ─────────────────────────────
  // STATE
  // ─────────────────────────────

  const [workers, setWorkers] =
    useState<Worker[]>([]);

  const [skills, setSkills] =
    useState<Skill[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [refreshing,
    setRefreshing] =
    useState(false);

  const [search, setSearch] =
    useState("");

  const [selectedSkill,
    setSelectedSkill] =
    useState("");



  // ─────────────────────────────
  // PROTECTED ROUTE
  // ─────────────────────────────

  if (!user) {

    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }



  // ─────────────────────────────
  // HELPERS
  // ─────────────────────────────

  const validImage = (
    url?: string
  ) => {

    return !!url &&
      url.trim() !== "";
  };



  // ─────────────────────────────
  // FETCH DATA
  // ─────────────────────────────

  const fetchData = async (
    silent = false
  ) => {

    try {

      if (!silent) {

        setLoading(true);

      } else {

        setRefreshing(true);
      }



      const [
        workersData,
        skillsData
      ] = await Promise.all([

        api.get<Worker[]>(
          "/workers"
        ),

        api.get<Skill[]>(
          "/skills"
        )
      ]);



      setWorkers(

        Array.isArray(
          workersData
        )
            ? workersData
            : []
      );



      setSkills(

        Array.isArray(
          skillsData
        )
            ? skillsData
            : []
      );

    } catch (err: any) {

      toast.error(

        err?.message ||

        "Unable to load workers."
      );

    } finally {

      setLoading(false);

      setRefreshing(false);
    }
  };



  // ─────────────────────────────
  // INITIAL FETCH
  // ─────────────────────────────

  useEffect(() => {

    fetchData();

  }, []);



  // ─────────────────────────────
  // FILTER WORKERS
  // ─────────────────────────────

  const filteredWorkers =
    useMemo(() => {

      return workers.filter(
        (worker) => {

          const query =
            search
              .trim()
              .toLowerCase();



          const matchesSearch =

            worker.name
              ?.toLowerCase()
              .includes(query)

            ||

            worker.skillName
              ?.toLowerCase()
              .includes(query)

            ||

            worker.location
              ?.toLowerCase()
              .includes(query);



          const matchesSkill =

            !selectedSkill ||

            worker.skillName ===
              selectedSkill;



          return (
            matchesSearch &&
            matchesSkill
          );
        }
      );

    }, [
      workers,
      search,
      selectedSkill
    ]);



  // ─────────────────────────────
  // UI
  // ─────────────────────────────

  return (

    <div
      className="
        flex
        flex-col
        gap-6
        p-4
        md:p-8
        min-h-full
      "
    >



      {/* HEADER */}

      <header className="animate-fade-up">

        <div className="card-glass p-6">

          <div
            className="
              flex
              flex-col
              xl:flex-row
              xl:items-center
              xl:justify-between
              gap-5
            "
          >



            {/* TITLE */}

            <div>

              <div className="flex items-center gap-3">

                <div
                  className="
                    w-12
                    h-12
                    rounded-2xl
                    flex
                    items-center
                    justify-center
                  "
                  style={{
                    background:
                      "linear-gradient(135deg, oklch(0.52 0.20 258), oklch(0.58 0.20 195))"
                  }}
                >

                  <Users className="w-6 h-6 text-white" />

                </div>



                <div>

                  <h1
                    className="
                      text-3xl
                      font-bold
                      text-slate-800
                      tracking-tight
                    "
                  >

                    Explore Workers

                  </h1>



                  <p className="text-slate-500 text-sm mt-1">

                    {loading

                      ? "Loading workers..."

                      : `${filteredWorkers.length} verified workers available`}
                  </p>

                </div>

              </div>

            </div>



            {/* ACTIONS */}

            <div className="flex items-center gap-3">

              <button
                onClick={() =>
                  fetchData(true)
                }

                disabled={refreshing}

                className="
                  btn-glass
                  h-11
                  px-4
                  text-sm
                  flex
                  items-center
                  gap-2
                "
              >

                {refreshing ? (

                  <Loader2 className="w-4 h-4 animate-spin" />

                ) : (

                  <RefreshCcw className="w-4 h-4" />

                )}

                Refresh

              </button>

            </div>

          </div>



          {/* SKILL FILTERS */}

          <div
            className="
              flex
              flex-wrap
              gap-2
              mt-6
            "
          >

            <button
              onClick={() =>
                setSelectedSkill("")
              }

              className={`
                transition-all
                text-xs
                font-semibold
                px-4
                py-2
                rounded-full
                border
                duration-200

                ${
                  selectedSkill === ""

                    ? "text-white border-transparent shadow-lg"

                    : "text-slate-600 hover:bg-white/70"
                }
              `}

              style={
                selectedSkill === ""

                  ? {
                      background:
                        "oklch(0.52 0.20 258)",

                      boxShadow:
                        "0 4px 12px oklch(0.52 0.20 258 / 40%)"
                    }

                  : {
                      background:
                        "oklch(1 0 0 / 55%)",

                      border:
                        "1px solid oklch(0 0 0 / 10%)"
                    }
              }
            >

              All

            </button>



            {skills.map((skill) => (

              <button
                key={skill.id}

                onClick={() =>

                  setSelectedSkill(

                    selectedSkill ===
                    skill.name

                      ? ""

                      : skill.name
                  )
                }

                className={`
                  transition-all
                  text-xs
                  font-semibold
                  px-4
                  py-2
                  rounded-full
                  border
                  duration-200

                  ${
                    selectedSkill ===
                    skill.name

                      ? "text-white border-transparent shadow-lg"

                      : "text-slate-600 hover:bg-white/70"
                  }
                `}

                style={
                  selectedSkill ===
                  skill.name

                    ? {
                        background:
                          "oklch(0.52 0.20 258)",

                        boxShadow:
                          "0 4px 12px oklch(0.52 0.20 258 / 40%)"
                      }

                    : {
                        background:
                          "oklch(1 0 0 / 55%)",

                        border:
                          "1px solid oklch(0 0 0 / 10%)"
                      }
                }
              >

                {skill.name}

              </button>

            ))}

          </div>



          {/* SEARCH */}

          <div className="relative mt-5">

            <Search
              className="
                absolute
                left-4
                top-1/2
                -translate-y-1/2
                w-4
                h-4
                text-slate-400
              "
            />



            <input
              type="text"

              placeholder="Search by worker name, skill or location..."

              value={search}

              onChange={(e) =>
                setSearch(
                  e.target.value
                )
              }

              className="
                input-glass
                h-12
                pl-11
              "
            />

          </div>

        </div>

      </header>



      {/* WORKERS GRID */}

      <div
        className="
          grid
          grid-cols-1
          md:grid-cols-2
          xl:grid-cols-3
          gap-5
        "
      >

        {/* LOADING */}

        {loading ? (

          Array.from({
            length: 6
          }).map((_, i) => (

            <div
              key={i}

              className="
                card-glass
                glass-shimmer
                h-72
                animate-pulse
              "
            />

          ))

        ) : filteredWorkers.length > 0 ? (

          filteredWorkers.map(
            (worker) => (

              <Link
                key={worker.id}

                to={`/worker/${worker.id}`}

                className="
                  group
                  block
                  animate-fade-up
                "
              >

                <div
                  className="
                    card-job
                    transition-all
                    duration-300
                    hover:-translate-y-1
                    hover:shadow-2xl
                  "
                >



                  {/* TOP */}

                  <div className="flex gap-4 mb-4">

                    {/* IMAGE */}

                    <div
                      className="
                        w-16
                        h-16
                        rounded-2xl
                        overflow-hidden
                        flex-shrink-0
                        shadow-sm
                      "
                    >

                      {validImage(
                        worker.imageUrl
                      ) ? (

                        <img
                          src={worker.imageUrl}
                          alt={worker.name}

                          onError={(e) => {

                            e.currentTarget.onerror = null;

                            e.currentTarget.style.display =
                              "none";
                          }}

                          className="
                            w-full
                            h-full
                            object-cover
                          "
                        />

                      ) : (

                        <div
                          className="
                            w-full
                            h-full
                            flex
                            items-center
                            justify-center
                            text-white
                            text-2xl
                            font-bold
                            uppercase
                            select-none
                          "
                          style={{
                            background:
                              "linear-gradient(135deg, oklch(0.52 0.20 258), oklch(0.58 0.20 195))"
                          }}
                        >

                          {worker.name?.charAt(0)}

                        </div>

                      )}

                    </div>



                    {/* INFO */}

                    <div className="flex-1 min-w-0">

                      <h3
                        className="
                          font-bold
                          text-slate-800
                          truncate
                        "
                      >

                        {worker.name}

                      </h3>



                      <p
                        className="
                          text-xs
                          font-semibold
                          mt-0.5
                        "
                        style={{
                          color:
                            "oklch(0.52 0.20 258)"
                        }}
                      >

                        {worker.skillName}

                      </p>



                      <div
                        className="
                          flex
                          items-center
                          gap-1
                          mt-1
                        "
                      >

                        <MapPin
                          className="
                            w-3
                            h-3
                            text-slate-400
                          "
                        />

                        <span
                          className="
                            text-xs
                            text-slate-400
                            truncate
                          "
                        >

                          {worker.location}

                        </span>

                      </div>

                    </div>

                  </div>



                  <div className="divider-glass mb-4" />



                  {/* STATUS */}

                  <div
                    className="
                      flex
                      items-center
                      justify-between
                      mb-5
                    "
                  >

                    <div
                      className="
                        flex
                        items-center
                        gap-1.5
                        px-2.5
                        py-1
                        rounded-lg
                      "
                      style={{
                        background:
                          "oklch(0.88 0.08 55 / 25%)",

                        border:
                          "1px solid oklch(0.78 0.12 55 / 30%)"
                      }}
                    >

                      <Star
                        className="
                          w-3.5
                          h-3.5
                          fill-amber-500
                          text-amber-500
                        "
                      />

                      <span
                        className="
                          text-xs
                          font-bold
                          text-amber-700
                        "
                      >

                        {worker.rating

                          ? worker.rating.toFixed(1)

                          : "New"}

                      </span>

                    </div>



                    <div className="flex items-center gap-1.5">

                      <span
                        className={`
                          w-2
                          h-2
                          rounded-full

                          ${
                            worker.isAvailable

                              ? "bg-green-500"

                              : "bg-slate-300"
                          }
                        `}
                      />



                      <span
                        className={`
                          text-[11px]
                          font-semibold

                          ${
                            worker.isAvailable

                              ? "text-green-600"

                              : "text-slate-400"
                          }
                        `}
                      >

                        {worker.isAvailable

                          ? "Available"

                          : "Busy"}

                      </span>

                    </div>

                  </div>



                  {/* FOOTER */}

                  <div
                    className="
                      flex
                      items-center
                      justify-between
                    "
                  >

                    <span
                      className="
                        text-lg
                        font-bold
                        text-slate-800
                      "
                    >

                      ₹{worker.wage}

                      <span
                        className="
                          text-xs
                          font-normal
                          text-slate-400
                        "
                      >

                        /day

                      </span>

                    </span>



                    <div
                      className="
                        btn-glass
                        text-xs
                        px-4
                        py-2
                        transition-all
                        duration-200
                        group-hover:text-white
                      "
                    >

                      View Profile

                    </div>

                  </div>

                </div>

              </Link>

            )
          )

        ) : (

          <div className="col-span-full">

            <div
              className="
                card-glass
                p-16
                text-center
              "
            >

              <Hammer
                className="
                  w-12
                  h-12
                  mx-auto
                  mb-3
                  text-slate-300
                "
              />



              <h3
                className="
                  font-semibold
                  text-slate-600
                  mb-1
                "
              >

                No workers found

              </h3>



              <p
                className="
                  text-sm
                  text-slate-400
                "
              >

                Try changing your search or filters.

              </p>



              <button
                onClick={() => {

                  setSearch("");

                  setSelectedSkill("");
                }}

                className="
                  btn-glass
                  mt-5
                  mx-auto
                  text-sm
                  px-5
                  py-2
                "
              >

                Clear Filters

              </button>

            </div>

          </div>

        )}

      </div>

    </div>
  );
}