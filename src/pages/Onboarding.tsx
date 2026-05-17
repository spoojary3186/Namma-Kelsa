import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import { toast } from "sonner";
import {
  Briefcase,
  Save,
  Upload,
  Loader2
} from "lucide-react";

export default function Onboarding() {

  const { user } = useAuth();

  const navigate = useNavigate();



  // ─────────────────────────────
  // STATE
  // ─────────────────────────────

  const [skills, setSkills] =
    useState<any[]>([]);

  const [existingProfile,
    setExistingProfile] =
    useState<any>(null);

  const [profileImage,
    setProfileImage] =
    useState<File | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [fetching, setFetching] =
    useState(true);



  const [formData, setFormData] =
    useState({

      name: "",

      phone: "",

      skillId: "",

      wage: "",

      location: "",

      description: "",

      imageUrl: ""
    });



  // ─────────────────────────────
  // FETCH INITIAL DATA
  // ─────────────────────────────

  useEffect(() => {

    if (!user) return;



    async function loadData() {

      try {

        const [
          skillsData,
          workers
        ] = await Promise.all([

          api.get("/skills"),

          api.get("/workers")
        ]);



        setSkills(skillsData);



        const mine =
          workers.find(
            (w: any) =>
              Number(w.userId) ===
              Number(user.userId)
          );



        if (mine) {

          setExistingProfile(mine);



          setFormData({

            name:
              mine.name || "",

            phone:
              mine.phone || "",

            skillId:
              mine.skillId
                ?.toString() || "",

            wage:
              mine.wage
                ?.toString() || "",

            location:
              mine.location || "",

            description:
              mine.description || "",

            imageUrl:
              mine.imageUrl || ""
          });
        }

      } catch (err: any) {

        toast.error(
          err?.message ||
          "Failed to load profile data."
        );

      } finally {

        setFetching(false);
      }
    }



    loadData();

  }, [user]);



  // ─────────────────────────────
  // INPUT CHANGE
  // ─────────────────────────────

  const updateField = (
    field: string,
    value: string
  ) => {

    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };



  // ─────────────────────────────
  // SUBMIT
  // ─────────────────────────────

  const handleSubmit = async (
    e: React.FormEvent
  ) => {

    e.preventDefault();

    if (!user || loading) return;



    // VALIDATION

    if (
      !formData.name.trim() ||
      !formData.phone.trim() ||
      !formData.skillId ||
      !formData.wage ||
      !formData.location.trim()
    ) {

      toast.error(
        "Please fill all required fields."
      );

      return;
    }



    setLoading(true);



    try {

      let uploadedImageUrl =
        formData.imageUrl || "";



      // ───────────────────────
      // PROFILE IMAGE UPLOAD
      // ───────────────────────

      if (profileImage) {

        const imageForm =
          new FormData();

        imageForm.append(
          "photo",
          profileImage
        );



        const uploadResponse =
          await fetch(

            "http://localhost:3000/api/upload-profile-image",

            {
              method: "POST",

              headers: {
                Authorization:
                  `Bearer ${user.token}`
              },

              body: imageForm
            }
          );



        const uploadData =
          await uploadResponse.json();



        if (!uploadResponse.ok) {

          throw new Error(

            uploadData.error ||

            "Profile image upload failed."
          );
        }



        uploadedImageUrl =
          uploadData.imageUrl;
      }



      // ───────────────────────
      // FINAL PAYLOAD
      // ───────────────────────

      const payload = {

        ...formData,

        imageUrl:
          uploadedImageUrl,

        skillId:
          parseInt(
            formData.skillId
          ),

        wage:
          parseInt(
            formData.wage
          )
      };



      // ───────────────────────
      // UPDATE PROFILE
      // ───────────────────────

      if (existingProfile) {

        await api.patch(

          `/workers/${existingProfile.id}`,

          payload,

          user.token
        );



        toast.success(
          "Work profile updated successfully."
        );
      }

      // ───────────────────────
      // CREATE PROFILE
      // ───────────────────────

      else {

        await api.post(

          "/workers",

          payload,

          user.token
        );



        toast.success(
          "Work profile created successfully."
        );
      }



      navigate("/my-profile");

    } catch (err: any) {

      toast.error(

        err?.message ||
        "Something went wrong."
      );

    } finally {

      setLoading(false);
    }
  };



  // ─────────────────────────────
  // LOADING
  // ─────────────────────────────

  if (fetching) {

    return (

      <div className="p-8 max-w-2xl mx-auto space-y-4">

        {[1, 2, 3].map(i => (

          <div
            key={i}
            className="
              card-glass
              glass-shimmer
              h-16
            "
          />

        ))}

      </div>
    );
  }



  // ─────────────────────────────
  // UI
  // ─────────────────────────────

  return (

    <div className="min-h-full p-4 md:p-8">

      <div className="max-w-2xl mx-auto animate-fade-up">



        {/* HEADER */}

        <div
          className="card-glass p-6 mb-6"
          style={{
            background:
              "linear-gradient(135deg, oklch(0.45 0.20 258 / 90%), oklch(0.40 0.18 230 / 90%))",

            border:
              "1px solid oklch(1 0 0 / 20%)"
          }}
        >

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
                  "oklch(1 0 0 / 18%)",

                border:
                  "1px solid oklch(1 0 0 / 25%)"
              }}
            >

              <Briefcase className="w-6 h-6 text-white" />

            </div>



            <div>

              <h1 className="text-2xl font-bold text-white">

                {existingProfile

                  ? "Edit Work Profile"

                  : "Set Up Work Profile"}

              </h1>



              <p className="text-white/70 text-sm">

                {existingProfile

                  ? "Update your work information and availability"

                  : "Complete your profile to start finding local jobs"}

              </p>

            </div>

          </div>

        </div>



        {/* FORM CARD */}

        <div className="card-glass p-6 md:p-8">

          <form
            onSubmit={handleSubmit}
            className="space-y-6"
          >



            {/* NAME + PHONE */}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div className="space-y-1.5">

                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Full Name
                </label>

                <input
                  required
                  value={formData.name}
                  onChange={(e) =>
                    updateField(
                      "name",
                      e.target.value
                    )
                  }
                  placeholder="Rajesh Kumar"
                  className="input-glass h-12"
                />

              </div>



              <div className="space-y-1.5">

                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Phone Number
                </label>

                <input
                  required
                  maxLength={10}
                  value={formData.phone}
                  onChange={(e) =>
                    updateField(
                      "phone",
                      e.target.value.replace(/\D/g, "")
                    )
                  }
                  placeholder="9876543210"
                  className="input-glass h-12"
                />

              </div>

            </div>



            {/* SKILL + WAGE */}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div className="space-y-1.5">

                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Primary Skill
                </label>

                <select
                  value={formData.skillId}
                  onChange={(e) =>
                    updateField(
                      "skillId",
                      e.target.value
                    )
                  }
                  required
                  className="input-glass h-12 cursor-pointer"
                >

                  <option value="">
                    Select your skill...
                  </option>

                  {skills.map((s) => (

                    <option
                      key={s.id}
                      value={s.id}
                    >
                      {s.name}
                    </option>

                  ))}

                </select>

              </div>



              <div className="space-y-1.5">

                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Daily Rate (₹)
                </label>

                <input
                  required
                  type="number"
                  value={formData.wage}
                  onChange={(e) =>
                    updateField(
                      "wage",
                      e.target.value
                    )
                  }
                  placeholder="500"
                  className="input-glass h-12"
                />

              </div>

            </div>



            {/* LOCATION */}

            <div className="space-y-1.5">

              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Service Area / Location
              </label>

              <input
                required
                value={formData.location}
                onChange={(e) =>
                  updateField(
                    "location",
                    e.target.value
                  )
                }
                placeholder="Whitefield, Bengaluru"
                className="input-glass h-12"
              />

            </div>



            {/* PROFILE IMAGE */}

            <div className="space-y-2">

              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Profile Photo
              </label>



              <label
                className="
                  flex
                  items-center
                  justify-center
                  h-40
                  rounded-2xl
                  border-2
                  border-dashed
                  border-slate-300
                  bg-white/40
                  cursor-pointer
                  hover:border-blue-500
                  transition-all
                "
              >

                <input
                  type="file"
                  accept="image/*"
                  className="hidden"

                  onChange={(e) => {

                    if (e.target.files?.[0]) {

                      setProfileImage(
                        e.target.files[0]
                      );
                    }
                  }}
                />



                <div className="text-center">

                  <Upload className="w-8 h-8 mx-auto text-slate-500 mb-2" />

                  <p className="font-semibold text-slate-700">
                    Upload Profile Photo
                  </p>

                  <p className="text-sm text-slate-400">
                    JPG, PNG, WEBP
                  </p>

                </div>

              </label>



              {(profileImage || formData.imageUrl) && (

                <div className="flex justify-center">

                  <img
                    src={
                      profileImage

                        ? URL.createObjectURL(profileImage)

                        : formData.imageUrl
                    }

                    alt="Preview"

                    className="
                      w-32
                      h-32
                      rounded-full
                      object-cover
                      border-4
                      border-white
                      shadow-lg
                    "
                  />

                </div>

              )}

            </div>



            {/* DESCRIPTION */}

            <div className="space-y-1.5">

              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Experience & Skills Summary
              </label>

              <textarea
                value={formData.description}
                onChange={(e) =>
                  updateField(
                    "description",
                    e.target.value
                  )
                }
                placeholder="Tell customers about your experience, tools you use, and years of expertise..."
                className="
                  input-glass
                  min-h-[120px]
                  resize-none
                  py-3
                "
              />

            </div>



            {/* SUBMIT */}

            <button
              type="submit"
              disabled={loading}
              className="
                btn-primary
                w-full
                h-12
                justify-center
                gap-2
              "
            >

              {loading ? (

                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>

              ) : (

                <>
                  <Save className="w-4 h-4" />

                  {existingProfile

                    ? "Update Profile"

                    : "Create Work Profile"}
                </>

              )}

            </button>

          </form>

        </div>

      </div>

    </div>
  );
}