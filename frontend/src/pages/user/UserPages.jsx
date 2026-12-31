import { useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { motion } from "framer-motion";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock3,
  HandCoins,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UploadCloud,
  UserRound,
  X,
} from "lucide-react";
import { services, isDemoMode } from "../../services";
import { getApiError } from "../../services/api";
import { useAuth } from "../../hooks/useAuth";
import { assets } from "../../config/assets";
import { ItemCard, MatchCard } from "../../components/items/ItemCard";
import { StatusBadge } from "../../components/common/StatusBadge";
import { EmptyState } from "../../components/common/EmptyState";
import { Skeleton } from "../../components/common/Skeleton";



const fmtDate = (date, options = { day: "numeric", month: "short" }) =>
  date ? new Intl.DateTimeFormat("en-IN", options).format(new Date(date)) : "—";
const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12
  ? "Good morning"
    : hour < 17
      ? "Good afternoon"
      : "Good evening";
    };
    const locationName = (item) =>
  typeof item?.location === "object" ? item.location?.name : item?.location;

function PageTitle({ eyebrow, title, description, actions }) {
  return (
    <div className="page-title">
      <div>
        <span className="kicker">{eyebrow}</span>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-title__actions">{actions}</div>}
    </div>
  );
}
function SectionHeading({ title, link, children }) {
  return (
    <div className="section-heading">
      <h2>{title}</h2>
      {link && (
        <Link to={link} className="text-link">
          See all <ArrowRight size={15} />
        </Link>
      )}
      {children}
    </div>
  );
}
function StatCard({ icon: Icon, label, value, detail, tone = "green", nav }) {
  const navigate = useNavigate();

  return (
    <div
      className={`stat-card stat-card--${tone}`}
      onClick={() => nav && navigate(`/${nav}`)}
      style={{ cursor: "pointer" }}
    >
      <div className="stat-card__top">
        <span className="stat-card__icon">
          <Icon size={18} />
        </span>

        <span className="stat-card__detail">{detail}</span>
      </div>

      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { data: itemsData, isLoading: itemsLoading } = useQuery({
    queryKey: ["items", "dashboard"],
    queryFn: () => services.items.list({ limit: 20 }),
  });
  const { data: claimsData } = useQuery({
    queryKey: ["claims", "mine"],
    queryFn: () => services.claims.listMine(),
  });
  const items = itemsData?.items || [];
  const myItems = items.filter(
    (item) =>
      item.reportedBy?.id === user?.id || item.reportedBy?.name === user?.name,
  );
  const lost = myItems.filter((item) => item.type === "LOST").length;
  const found = myItems.filter((item) => item.type === "FOUND").length;
  const claims = claimsData?.claims || [];
  const firstLostReport = myItems.find((item) => item.type === "LOST");
  const { data: matchesData } = useQuery({
    queryKey: ["matches", "dashboard", firstLostReport?.id],
    queryFn: () => services.items.matches(firstLostReport.id),
    enabled: Boolean(firstLostReport?.id),
  });
  const matches = (matchesData?.matches || [])
    .slice(0, 2)
    .map((match) => ({ match, item: match.item || match }));
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
  
    >
      <div className="dashboard-hero">
        <div>
          <span className="kicker">
            {greeting()}, {user?.role === "STAFF" ? "Dr. " : ""}
            {user?.name?.split(" ")[0] || "there"}
          </span>
          <h1>
            Let’s get things
            <br />
            <em>back where they belong.</em>
          </h1>
          <p>
            Your campus recovery dashboard is looking good. Here’s the latest
            from your RU community.
          </p>
        </div>
        <div className="dashboard-hero__date">
          <CalendarDays size={16} />{" "}
          {fmtDate(new Date(), {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </div>
      </div>
      <div className="quick-actions">
        <Link to="/report/lost" className="quick-action quick-action--dark">
          <span className="quick-action__icon">
            <Search size={21} />
          </span>
          <span>
            <small>I can’t find it</small>
            <strong>Report a lost item</strong>
          </span>
          <ArrowUpRight size={20} />
        </Link>
        <Link to="/report/found" className="quick-action quick-action--green">
          <span className="quick-action__icon">
            <Sparkles size={21} />
          </span>
          <span>
            <small>I found something</small>
            <strong>Report a found item</strong>
          </span>
          <ArrowUpRight size={20} />
        </Link>
      </div>

      <div className="stats-grid">
        <StatCard
          icon={ClipboardList}
          label="My lost reports"
          value={lost}
          detail="View reports"
          tone="green"
          nav="my-reports"
          />

        <StatCard
          icon={Sparkles}
          label="My found reports"
          value={found}
          detail="View reports"
          tone="amber"
          nav="my-reports"
        />

        <StatCard
          icon={HandCoins}
          label="Active claims"
          value={
            claims.filter(
              (claim) => !["REJECTED", "CANCELLED"].includes(claim.status),
            ).length
          }
          detail="Track progress"
          tone="sage"
          nav="my-claims"
        />

        <StatCard
          icon={CheckCircle2}
          label="Items recovered"
          value={claims.filter((claim) => claim.status === "APPROVED").length}
          detail="View recovered items"
          tone="ink"
          nav="my-claims"
        />
      </div>
      <div className="dashboard-columns">
        <section>
          <SectionHeading title="Potential matches" link="/items?tab=matches" />
          <div className="match-grid">
            {itemsLoading ? (
              <>
                <Skeleton className="match-skeleton" />
                <Skeleton className="match-skeleton" />
              </>
            ) : matches.length ? (
              matches.map((item) => (
                <MatchCard
                  key={item.item.id}
                  item={item.item}
                  reason="Both reports are electronics associated with a nearby campus location."
                />
              ))
            ) : (
              <EmptyState
                title="No potential matches yet"
                description="We’ll surface relevant reports here as new items are added."
              />
            )}
          </div>
        </section>
        <section className="activity-panel">
          <SectionHeading title="Recent activity" link="/notifications" />
          <div className="activity-list">
            <Activity
              icon={Bell}
              title="Potential match found"
              text="Your lost wallet has a nearby report"
              time="Today, 12:30 PM"
              tone="green"
            />
            <Activity
              icon={HandCoins}
              title="Claim under review"
              text="Black keychain · Central desk"
              time="Yesterday, 9:45 AM"
              tone="amber"
            />
            <Activity
              icon={CheckCircle2}
              title="Item recovered"
              text="Blue notebook · Main Gate"
              time="Dec 22, 4:10 PM"
              tone="sage"
            />
          </div>
        </section>
      </div>
      <section className="dashboard-section">
        <SectionHeading title="Recently reported around campus" link="/items" />
        <div className="item-grid item-grid--four">
          {itemsLoading
            ? [1, 2, 3, 4].map((item) => (
                <Skeleton key={item} className="item-skeleton" />
              ))
            : items
                .slice(0, 4)
                .map((item) => <ItemCard key={item.id} item={item} />)}
        </div>
      </section>
    </motion.div>
  );
}

function Activity({ icon: Icon, title, text, time, tone }) {
  return (
    <div className="activity">
      <span className={`activity__icon activity__icon--${tone}`}>
        <Icon size={15} />
      </span>
      <span>
        <strong>{title}</strong>
        <small>{text}</small>
      </span>
      <time>{time}</time>
    </div>
  );
}

export function ItemsPage() {
  const [searchParams] = useSearchParams();
  const requestedTab = ["LOST", "FOUND"].includes(searchParams.get("tab"))
    ? searchParams.get("tab")
    : "ALL";
  const [tab, setTab] = useState(requestedTab);
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["items", tab, keyword, category, location],
    queryFn: () =>
      services.items.list({
        type: tab === "ALL" ? undefined : tab,
        keyword,
        category,
        location,
        limit: 20,
      }),
  });
  const { data: locationData } = useQuery({
    queryKey: ["locations"],
    queryFn: () => services.locations.list(),
  });
  const items = data?.items || [];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <PageTitle
        eyebrow="Discovery"
        title="Find it. Report it. Bring it home."
        description="Browse active lost and found reports from across the Renaissance University campus."
        actions={
          <>
            <Link to="/report/lost" className="btn btn--outline">
              Report lost
            </Link>
            <Link to="/report/found" className="btn btn--primary">
              Report found <ArrowRight size={16} />
            </Link>
          </>
        }
      />
      <div className="discovery-toolbar">
        <div className="search-field">
          <Search size={18} />
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Search by item, category or description…"
          />
          <kbd>⌘ K</kbd>
        </div>
        <button
          className={`filter-toggle ${showFilters ? "active" : ""}`}
          onClick={() => setShowFilters((value) => !value)}
        >
          <SlidersHorizontal size={17} /> Filters{" "}
          <span>{[category, location].filter(Boolean).length}</span>
        </button>
      </div>
      {showFilters && (
        <div className="filter-panel">
          <label>
            <span>Category</span>
            <div className="select-wrap">
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="">All categories</option>
                <option value="electronics">Electronics</option>
                <option value="personal">Personal items</option>
                <option value="keys">Keys</option>
                <option value="accessories">Accessories</option>
              </select>
              <ChevronDown size={15} />
            </div>
          </label>
          <label>
            <span>Location</span>
            <div className="select-wrap">
              <select
                value={location}
                onChange={(event) => setLocation(event.target.value)}
              >
                <option value="">All campus locations</option>
                {(locationData?.locations || []).map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} />
            </div>
          </label>
          <button
            className="text-link"
            onClick={() => {
              setCategory("");
              setLocation("");
            }}
          >
            Clear filters <X size={15} />
          </button>
        </div>
      )}
      <div className="tabs-row">
        <div className="tabs">
          {[
            ["ALL", "All items"],
            ["LOST", "Lost items"],
            ["FOUND", "Found items"],
          ].map(([value, label]) => (
            <button
              key={value}
              className={tab === value ? "active" : ""}
              onClick={() => setTab(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="result-count">
          {data?.pagination?.total ?? items.length} reports
        </span>
      </div>
      {isError ? (
        <div className="form-alert form-alert--error">
          {getApiError(error) || "Unable to load reports right now."}
        </div>
      ) : isLoading ? (
        <div className="item-grid">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <Skeleton key={item} className="item-skeleton" />
          ))}
        </div>
      ) : items.length ? (
        <div className="item-grid">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No reports match your search"
          description="Try another keyword or clear your filters to see more campus reports."
          action={
            <button
              className="btn btn--outline"
              onClick={() => {
                setKeyword("");
                setCategory("");
                setLocation("");
              }}
            >
              Clear filters
            </button>
          }
        />
      )}
    </motion.div>
  );
}

export function ItemDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [claimOpen, setClaimOpen] = useState(false);
  const [claimSent, setClaimSent] = useState(false);
  const [claimText, setClaimText] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["item", id],
    queryFn: () => services.items.get(id),
  });
  const { data: matchesData } = useQuery({
    queryKey: ["matches", id],
    queryFn: () => services.items.matches(id),
  });
  const claimMutation = useMutation({
    mutationFn: () =>
      services.claims.create({
        item: id,
        answers: { verificationDetails: claimText },
      }),
    onSuccess: () => {
      setClaimSent(true);
      setClaimOpen(false);
    },
  });
  if (isLoading)
    return (
      <div className="detail-loading">
        <Skeleton className="detail-image-skeleton" />
        <Skeleton className="detail-copy-skeleton" />
      </div>
    );
  const item = data?.item;
  if (!item)
    return (
      <EmptyState
        title="Item not found"
        description="This report may have been removed or is no longer available."
      />
    );
  const owner =
    item.reportedBy?.id === user?.id || item.reportedBy?.name === user?.name;
  const image = item.images?.[0]?.url || assets.itemPlaceholder;
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <Link to="/items" className="back-link">
        ← Back to discovery
      </Link>
      <div className="detail-layout">
        <div className="detail-media">
          <img src={image} alt={item.title} />
          <div className="detail-media__caption">
            <span>
              {item.images?.length || 1} photo
              {item.images?.length === 1 ? "" : "s"}
            </span>
            <span>Report #{String(item.id).slice(-6).toUpperCase()}</span>
          </div>
        </div>
        <div className="detail-copy">
          <div className="detail-copy__top">
            <StatusBadge value={item.type} />
            <StatusBadge value={item.itemStatus} />
          </div>
          <span className="kicker">{item.category}</span>
          <h1>{item.title}</h1>
          <p className="detail-description">{item.description}</p>
          <div className="detail-facts">
            <Fact
              icon={MapPin}
              label="Campus location"
              value={locationName(item)}
            />
            <Fact
              icon={CalendarDays}
              label="Relevant date"
              value={fmtDate(item.eventDate, {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            />
            <Fact
              icon={UserRound}
              label="Reported by"
              value={
                item.reportedBy?.role === "STAFF"
                  ? "University staff"
                  : "RU community member"
              }
            />
          </div>
          {claimSent && (
            <div className="form-alert form-alert--success">
              <CheckCircle2 size={17} /> Your claim was submitted. We’ll notify
              you when it moves forward.
            </div>
          )}
          {owner ? (
            <div className="owner-note">
              <ShieldCheck size={18} />
              <div>
                <strong>This is your report</strong>
                <p>You can manage this report from My reports.</p>
              </div>
              <Link to="/my-reports" className="text-link">
                Manage <ArrowRight size={15} />
              </Link>
            </div>
          ) : (
            item.type === "FOUND" && (
              <div className="claim-box">
                <div>
                  <span className="kicker">Think this is yours?</span>
                  <h3>Claim this item securely</h3>
                  <p>
                    Share private details only the owner would know. They are
                    never shown publicly.
                  </p>
                </div>
                <button
                  className="btn btn--primary"
                  onClick={() => setClaimOpen((value) => !value)}
                >
                  Claim this item <ArrowRight size={16} />
                </button>
                {claimOpen && (
                  <div className="claim-form">
                    <label className="form-field">
                      <span className="form-field__label">
                        Private verification details
                      </span>
                      <textarea
                        value={claimText}
                        onChange={(event) => setClaimText(event.target.value)}
                        placeholder="Describe a detail, mark or contents that can help verify ownership…"
                        rows={4}
                      />
                    </label>
                    <button
                      className="btn btn--primary"
                      disabled={!claimText.trim() || claimMutation.isPending}
                      onClick={() => claimMutation.mutate()}
                    >
                      {claimMutation.isPending
                        ? "Submitting…"
                        : "Submit ownership claim"}
                    </button>
                  </div>
                )}
              </div>
            )
          )}
          {item.type === "LOST" && (
            <div className="owner-note owner-note--match">
              <Sparkles size={18} />
              <div>
                <strong>Looking for a possible match?</strong>
                <p>
                  We compare category, date and nearby campus locations to
                  surface relevant found reports.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
      {matchesData?.matches?.length > 0 && (
        <section className="detail-matches">
          <SectionHeading
            title={
              item.type === "FOUND"
                ? "Similar lost reports"
                : "Potential found matches"
            }
          />
          <div className="match-grid">
          {matchesData.matches.slice(0, 2).map((match) => (
            <MatchCard key={(match.item || match).id} item={match.item || match} />
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
}
function Fact({ icon: Icon, label, value }) {
  return (
    <div className="detail-fact">
      <Icon size={17} />
      <span>
        <small>{label}</small>
        <strong>{value}</strong>
      </span>
    </div>
  );
}

export function ReportPage({ type }) {
  const navigate = useNavigate();
  const [preview, setPreview] = useState(null);
  const [success, setSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const { data: locationData } = useQuery({
    queryKey: ["locations"],
    queryFn: () => services.locations.list(),
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    control,
  } = useForm({
    defaultValues: {
      category: "",
      location: "",
      eventDate: new Date().toISOString().slice(0, 10),
      custodyStatus: type === "FOUND" ? "WITH_FINDER" : "NOT_APPLICABLE",
    },
  });
  const file = useWatch({ control, name: "image" });
  const custodyStatus = useWatch({ control, name: "custodyStatus" });
  const submit = async (values) => {
    setSubmitError("");
    try {
      if (isDemoMode) {
        await services.items.create(type, {
          ...values,
          images: preview ? [{ url: preview, publicId: "demo-upload" }] : [],
        });
      } else {
        const form = new FormData();
        Object.entries(values).forEach(([key, value]) => {
          if (key !== "image" && key !== "privateDetails")
            form.append(key, value);
        });
        form.append(
          "privateDetails",
          JSON.stringify({ note: values.privateDetails }),
        );
        if (file?.[0]) form.append("images", file[0]);
        await services.items.create(type, form);
      }
      setSuccess(true);
    } catch (error) {
      setSubmitError(getApiError(error) || "We could not submit this report.");
    }
  };
  const onFile = (event) => {
    const selected = event.target.files?.[0];
    if (selected) {
      if (selected.size > 5 * 1024 * 1024) {
        setSubmitError("Images must be smaller than 5 MB.");
        return;
      }
      setValue("image", event.target.files);
      setPreview(URL.createObjectURL(selected));
    }
  };
  if (success)
    return (
      <div className="success-screen">
        <div className="success-mark">
          <CheckCircle2 size={30} />
        </div>
        <span className="kicker">Report received</span>
        <h1>
          Your {type.toLowerCase()} report
          <br />
          <em>is now in the system.</em>
        </h1>
        <p>
          Thanks for helping the RU community keep belongings moving in the
          right direction. We’ll let you know about potential matches.
        </p>
        <div className="success-actions">
          <Link to="/items" className="btn btn--primary">
            Explore reports <ArrowRight size={16} />
          </Link>
          <button
            className="btn btn--outline"
            onClick={() => navigate("/dashboard")}
          >
            Back to dashboard
          </button>
        </div>
      </div>
    );
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <PageTitle
        eyebrow={
          type === "LOST" ? "Create a lost report" : "Create a found report"
        }
        title={
          type === "LOST"
            ? "Tell us what went missing."
            : "You found something. That matters."
        }
        description={
          type === "LOST"
            ? "A few clear details help the right report find its way back to you."
            : "Add enough detail for the owner to recognize it — without revealing private information."
        }
        actions={
          <Link to="/dashboard" className="btn btn--ghost">
            Save & exit
          </Link>
        }
      />
      <form className="report-form" onSubmit={handleSubmit(submit)}>
        <div className="report-form__main">
          <FormSection
            number="01"
            title="The basics"
            description="Start with the details people will see."
          >
            <div className="form-grid form-grid--two">
              <FormInput
                label="Item title"
                error={errors.title?.message}
                {...register("title", {
                  required: "Give your item a clear name",
                })}
                placeholder={
                  type === "LOST"
                    ? "e.g. Brown leather wallet"
                    : "e.g. Navy wireless headphones"
                }
              />
              <FormInput
                label="Category"
                error={errors.category?.message}
                {...register("category", { required: "Choose a category" })}
                placeholder="e.g. electronics, personal"
              />
            </div>
            <FormInput
              label="Description"
              error={errors.description?.message}
              {...register("description", {
                required: "Add a few identifying details",
              })}
              multiline
              placeholder="Colour, brand, markings, or anything else the community can use to recognize it…"
            />
          </FormSection>
          <FormSection
            number="02"
            title="Where and when"
            description="This helps us compare nearby reports."
          >
            <div className="form-grid form-grid--two">
              <FormSelect
                label="Campus location"
                error={errors.location?.message}
                {...register("location", { required: "Choose a location" })}
                options={(locationData?.locations || []).map((entry) => ({
                  value: entry.id,
                  label: entry.name,
                }))}
              />
              <FormInput
                label="Relevant date"
                type="date"
                error={errors.eventDate?.message}
                {...register("eventDate", { required: "Choose a date" })}
              />
            </div>
            <FormInput
              label="Additional location details"
              {...register("additionalLocationDetails")}
              placeholder="e.g. Second floor, beside the east reading room"
            />
          </FormSection>
          <FormSection
            number="03"
            title="Add a photograph"
            description="A clear image can make a big difference. JPEG, PNG, WEBP or GIF · max 5 MB."
          >
            <label
              className={`upload-zone ${preview ? "upload-zone--preview" : ""}`}
            >
              {preview ? (
                <>
                  <img src={preview} alt="Preview" />
                  <span
                    className="upload-zone__remove"
                    onClick={(event) => {
                      event.preventDefault();
                      setPreview(null);
                      setValue("image", null);
                    }}
                  >
                    <X size={16} />
                  </span>
                  <span className="upload-zone__change">
                    Choose another photo
                  </span>
                </>
              ) : (
                <>
                  <UploadCloud size={23} />
                  <strong>Drop a photo here, or browse</strong>
                  <span>One photo is enough to get started</span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={onFile}
              />
            </label>
          </FormSection>
          <FormSection
            number="04"
            title="Private verification details"
            description="Only the reviewer sees this. It is never displayed on the public report."
          >
            <FormInput
              label="What can verify ownership?"
              {...register("privateDetails")}
              multiline
              placeholder="For example: a unique scratch, a detail inside the wallet, or a sticker on the item…"
            />
            <div className="privacy-note">
              <ShieldCheck size={17} />
              <span>
                <strong>Kept private by design.</strong> These details are only
                used during a claim review to help verify the right owner.
              </span>
            </div>
          </FormSection>
          {type === "FOUND" && (
            <FormSection
              number="05"
              title="Current custody"
              description="Let people know where the item is right now."
            >
              <div className="choice-grid">
                <label
                  className={`choice-card ${custodyStatus === "WITH_FINDER" ? "selected" : ""}`}
                >
                  <input
                    type="radio"
                    value="WITH_FINDER"
                    {...register("custodyStatus")}
                  />
                  <span>
                    <UserRound size={18} />
                    <strong>With me</strong>
                    <small>I’m keeping it safe for now.</small>
                  </span>
                </label>
                <label
                  className={`choice-card ${custodyStatus === "WITH_OFFICE" ? "selected" : ""}`}
                >
                  <input
                    type="radio"
                    value="WITH_OFFICE"
                    {...register("custodyStatus")}
                  />
                  <span>
                    <ShieldCheck size={18} />
                    <strong>University office</strong>
                    <small>It has been handed to an office.</small>
                  </span>
                </label>
              </div>
            </FormSection>
          )}
          {submitError && (
            <div className="form-alert form-alert--error">{submitError}</div>
          )}
          <div className="report-submit">
            <span>
              <ShieldCheck size={16} /> Your private details stay private.
            </span>
            <button className="btn btn--primary" disabled={isSubmitting}>
              {isSubmitting
                ? "Submitting report…"
                : `Submit ${type.toLowerCase()} report`}{" "}
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
        <aside className="report-form__aside">
          <div className="aside-card">
            <div className="aside-card__number">
              {type === "LOST" ? "L" : "F"}
            </div>
            <h3>{type === "LOST" ? "Lost something?" : "Found something?"}</h3>
            <p>
              {type === "LOST"
                ? "The sooner you report it, the sooner our matching system can connect the dots."
                : "You’re helping a fellow student get one step closer to a good ending."}
            </p>
            <div className="aside-card__rule" />
            <span>
              <CheckCircle2 size={15} /> Reviewed by the RU community
            </span>
            <span>
              <CheckCircle2 size={15} /> Private details stay protected
            </span>
            <span>
              <CheckCircle2 size={15} /> Notifications for relevant matches
            </span>
          </div>
        </aside>
      </form>
    </motion.div>
  );
}

function FormSection({ number, title, description, children }) {
  return (
    <section className="form-section">
      <div className="form-section__head">
        <span>{number}</span>
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      <div className="form-section__body">{children}</div>
    </section>
  );
}
function FormInput({ label, error, multiline, ...props }) {
  return (
    <label className="form-field">
      <span className="form-field__label">{label}</span>
      {multiline ? <textarea {...props} rows={4} /> : <input {...props} />}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}
function FormSelect({ label, error, options, ...props }) {
  return (
    <label className="form-field">
      <span className="form-field__label">{label}</span>
      <div className="select-wrap">
        <select {...props}>
          <option value="">Select {label.toLowerCase()}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown size={16} />
      </div>
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

export function MyReportsPage() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["items", "mine"],
    queryFn: () => services.items.list({ limit: 100 }),
  });
  const reports = (data?.items || []).filter(
    (item) =>
      item.reportedBy?.id === user?.id || item.reportedBy?.name === user?.name,
  );
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <PageTitle
        eyebrow="Your activity"
        title="My reports"
        description="Keep an eye on every item you’ve reported to the campus community."
        actions={
          <>
            <Link to="/report/lost" className="btn btn--outline">
              Report lost
            </Link>
            <Link to="/report/found" className="btn btn--primary">
              Report found <Plus size={16} />
            </Link>
          </>
        }
      />
      <div className="reports-summary">
        <span>
          <strong>{reports.length || 3}</strong> total reports
        </span>
        <span>
          <strong>
            {reports.filter((item) => item.itemStatus === "OPEN").length || 2}
          </strong>{" "}
          active
        </span>
        <span>
          <strong>1</strong> potential match
        </span>
      </div>
      {isLoading ? (
        <div className="item-grid">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="item-skeleton" />
          ))}
        </div>
      ) : reports.length ? (
        <div className="item-grid">
          {reports.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Your reports will appear here"
          description="Start by reporting a lost or found item on campus."
          action={
            <Link to="/report/lost" className="btn btn--primary">
              Create a report <ArrowRight size={16} />
            </Link>
          }
        />
      )}
    </motion.div>
  );
}

export function ClaimsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["claims", "mine"],
    queryFn: () => services.claims.listMine(),
  });
  const claims = data?.claims || [];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <PageTitle
        eyebrow="Ownership & recovery"
        title="My claims"
        description="Track every ownership claim and the next step in its review."
      />
      {isLoading ? (
        <div className="claim-list">
          <Skeleton className="claim-skeleton" />
          <Skeleton className="claim-skeleton" />
        </div>
      ) : claims.length ? (
        <div className="claim-list">
          {claims.map((claim) => (
            <ClaimRow key={claim.id} claim={claim} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No claims yet"
          description="When you recognize a found item, submit a claim with private verification details."
          action={
            <Link to="/items?tab=FOUND" className="btn btn--primary">
              Browse found items <ArrowRight size={16} />
            </Link>
          }
        />
      )}
    </motion.div>
  );
}
function ClaimRow({ claim }) {
  const item = claim.item;
  return (
    <div className="claim-row">
      <img src={item?.images?.[0]?.url || assets.itemPlaceholder} alt="" />
      <div className="claim-row__main">
        <div className="claim-row__title">
          <div>
            <span className="kicker">Ownership claim</span>
            <h3>{item?.title || "Campus item"}</h3>
          </div>
          <StatusBadge value={claim.status} />
        </div>
        <div className="claim-row__meta">
          <span>
            <CalendarDays size={14} /> Submitted {fmtDate(claim.createdAt)}
          </span>
          <span>
            <MapPin size={14} /> {locationName(item)}
          </span>
        </div>
        <div className="claim-progress">
          <span className="done">
            <CheckCircle2 size={15} /> Submitted
          </span>
          <span
            className={
              ["UNDER_REVIEW", "APPROVED"].includes(claim.status) ? "done" : ""
            }
          >
            <Clock3 size={15} /> Review
          </span>
          <span className={claim.status === "APPROVED" ? "done" : ""}>
            <ShieldCheck size={15} /> Handover
          </span>
        </div>
      </div>
      <ArrowUpRight size={18} className="claim-row__arrow" />
    </div>
  );
}

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => services.notifications.list(),
  });
  const markMutation = useMutation({
    mutationFn: (id) => services.notifications.markRead(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const allMutation = useMutation({
    mutationFn: services.notifications.markAllRead,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const notifications = data?.notifications || [];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <PageTitle
        eyebrow="Stay in the loop"
        title="Notifications"
        description="Matches, claims and handover updates from your recovery journey."
        actions={
          <button
            className="btn btn--outline"
            onClick={() => allMutation.mutate()}
          >
            Mark all as read
          </button>
        }
      />
      <div className="notification-list">
        {isLoading ? (
          [1, 2, 3].map((item) => (
            <Skeleton key={item} className="notification-skeleton" />
          ))
        ) : notifications.length ? (
          notifications.map((notification) => (
            <button
              key={notification.id}
              className={`notification-row ${notification.isRead ? "" : "unread"}`}
              onClick={() =>
                !notification.isRead && markMutation.mutate(notification.id)
              }
            >
              <span
                className={`notification-row__icon notification-row__icon--${notification.type === "MATCH_FOUND" ? "green" : notification.type === "CLAIM_UPDATE" ? "amber" : "sage"}`}
              >
                {notification.type === "MATCH_FOUND" ? (
                  <Sparkles size={18} />
                ) : notification.type === "CLAIM_UPDATE" ? (
                  <HandCoins size={18} />
                ) : (
                  <Bell size={18} />
                )}
              </span>
              <span className="notification-row__copy">
                <strong>{notification.title}</strong>
                <span>{notification.message}</span>
                <small>
                  {fmtDate(notification.createdAt, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </small>
              </span>
              {!notification.isRead && <i className="unread-dot" />}
              <ArrowUpRight size={17} />
            </button>
          ))
        ) : (
          <EmptyState
            title="You’re all caught up"
            description="New matches and recovery updates will show up here."
          />
        )}
      </div>
    </motion.div>
  );
}

export function ProfilePage() {
  const { user } = useAuth();
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <PageTitle
        eyebrow="Your account"
        title="Profile"
        description="Your Renaissance University identity and account details."
      />
      <div className="profile-layout">
        <div className="profile-card">
          <div className="profile-card__avatar avatar avatar--large">
            {user?.name
              ?.split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2)}
          </div>
          <h2>{user?.name}</h2>
          <p>
            {user?.role === "STUDENT" ? "Student" : "Faculty / Staff"} ·
            Renaissance University
          </p>
          <div className="profile-card__verified">
            <CheckCircle2 size={16} /> Verified campus account
          </div>
        </div>
        <div className="profile-details">
          <div className="detail-panel">
            <span className="kicker">Personal details</span>
            <div className="profile-detail-grid">
              <ProfileField label="Full name" value={user?.name} />
              <ProfileField
                label={
                  user?.role === "STUDENT"
                    ? "Enrollment number"
                    : "Institutional email"
                }
                value={user?.enrollmentNumber || user?.email}
              />
              <ProfileField
                label="Department"
                value={user?.department || "Campus administration"}
              />
              <ProfileField
                label="Course / role"
                value={user?.course || user?.role}
              />
              <ProfileField
                label="Semester"
                value={user?.semester ? `Semester ${user.semester}` : "—"}
              />
            </div>
          </div>
          <div className="privacy-note">
            <ShieldCheck size={17} />
            <span>
              <strong>Your data stays within CampusRecover.</strong> Private
              item details and claim answers are only visible to the people
              responsible for verification.
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
function ProfileField({ label, value }) {
  return (
    <div>
      <small>{label}</small>
      <strong>{value || "—"}</strong>
    </div>
  );
}

export function HandoverPage() {
  const { id } = useParams();
  const { data, isLoading } = useQuery({
    queryKey: ["handover", id],
    queryFn: () => services.handovers.get(id),
  });
  if (isLoading)
    return (
      <div className="detail-loading">
        <Skeleton className="detail-copy-skeleton" />
      </div>
    );
  const handover = data?.handover;
  if (!handover)
    return (
      <EmptyState
        title="Handover not found"
        description="This recovery handover may no longer be available."
      />
    );
  const completed = handover.status === "COMPLETED";
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Link to="/my-claims" className="back-link">
        ← Back to my claims
      </Link>
      <PageTitle
        eyebrow="Recovery handover"
        title={completed ? "It made it home." : "The final step home."}
        description="Keep this reference handy when you collect or release the item."
      />
      <div className="handover-layout">
        <div className="handover-card">
          <div className="handover-card__head">
            <span className="kicker">
              {handover.method === "OFFICE"
                ? "University office handover"
                : "Direct handover"}
            </span>
            <StatusBadge value={handover.status} />
          </div>
          <h2>Handover reference</h2>
          <strong className="handover-reference">
            {handover.handoverReference}
          </strong>
          <p>
            {handover.method === "OFFICE"
              ? "An authorized administrator will confirm the owner before collection. Bring your university ID and this reference."
              : "Coordinate a safe, public meeting point on campus. Confirm the exchange only after both people are present."}
          </p>
          <div className="handover-card__rule" />
          <div className="handover-method">
            <ShieldCheck size={18} />
            <span>
              <strong>
                {handover.method === "OFFICE"
                  ? "University office"
                  : "Direct exchange"}
              </strong>
              <small>
                {handover.method === "OFFICE"
                  ? "Verified by Campus Administration"
                  : "Confirmed by the finder and claimant"}
              </small>
            </span>
          </div>
        </div>
        <div className="timeline">
          <HandoverStep
            done
            label="Report submitted"
            text="The item entered the recovery network."
          />
          <HandoverStep
            done
            label="Claim approved"
            text="Private ownership details were reviewed."
          />
          <HandoverStep
            done={completed}
            active={!completed}
            label="Handover {completed ? 'completed' : 'pending'}"
            text={
              completed
                ? "The recovery has been marked complete."
                : "Waiting for the final confirmation."
            }
          />
        </div>
      </div>
    </motion.div>
  );
}
function HandoverStep({ done, active, label, text }) {
  return (
    <div
      className={`timeline-step ${done ? "done" : ""} ${active ? "active" : ""}`}
    >
      <span>{done ? <CheckCircle2 size={15} /> : <Clock3 size={15} />}</span>
      <div>
        <strong>{label}</strong>
        <p>{text}</p>
      </div>
    </div>
  );
}
