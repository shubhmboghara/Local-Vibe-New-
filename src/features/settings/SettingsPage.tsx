import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Camera,
  CheckCircle2,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  Trash2,
  User as UserIcon,
} from "lucide-react"
import { toast } from "sonner"
import { usersApi } from "@/lib/api/users.api"
import { queryKeys } from "@/lib/api/queryKeys"
import { useAuth } from "@/app/providers/AuthProvider"
import { Avatar } from "@/components/ui/Avatar"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Field, Input, Textarea } from "@/components/ui/FormControls"

export function SettingsPage() {
  const { user, setUser, refreshUser } = useAuth()
  const queryClient = useQueryClient()
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const bannerInputRef = useRef<HTMLInputElement>(null)

  // Profile fields (only name & bio supported by backend PUT /api/users/profile)
  const [name, setName] = useState(user?.name || "")
  const [bio, setBio] = useState(user?.bio || "")

  // Email change flow
  const [newEmail, setNewEmail] = useState("")
  const [emailOtp, setEmailOtp] = useState("")
  const [emailStep, setEmailStep] = useState<"idle" | "otp">("idle")

  // Password change flow
  const [oldPassword, setOldPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  // Phone number
  const phoneQuery = useQuery({
    queryKey: queryKeys.users.phone,
    queryFn: ({ signal }) => usersApi.getPhone(signal),
  })
  const [phoneNumber, setPhoneNumber] = useState("")

  useEffect(() => {
    if (user) {
      setName(user.name || "")
      setBio(user.bio || "")
    }
  }, [user])

  useEffect(() => {
    if (phoneQuery.data?.phoneNumber) {
      setPhoneNumber(phoneQuery.data.phoneNumber)
    }
  }, [phoneQuery.data?.phoneNumber])

  const updateProfileMutation = useMutation({
    mutationFn: () => usersApi.updateProfile({ name: name.trim(), bio: bio.trim() }),
    onSuccess: (res) => {
      setUser(res.user)
      queryClient.invalidateQueries({ queryKey: queryKeys.users.myProfile })
      toast.success("Profile details saved.")
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not update profile."),
  })

  const uploadAvatarMutation = useMutation({
    mutationFn: (file: File) => usersApi.uploadAvatar(file),
    onSuccess: (res) => {
      setUser(res.user)
      queryClient.invalidateQueries({ queryKey: queryKeys.users.myProfile })
      toast.success("Profile photo updated.")
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to upload avatar."),
  })

  const deleteAvatarMutation = useMutation({
    mutationFn: () => usersApi.deleteAvatar(),
    onSuccess: (res) => {
      setUser(res.user)
      queryClient.invalidateQueries({ queryKey: queryKeys.users.myProfile })
      toast.success("Profile photo removed.")
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to remove avatar."),
  })

  const uploadBannerMutation = useMutation({
    mutationFn: (file: File) => usersApi.uploadBanner(file),
    onSuccess: (res) => {
      setUser(res.user)
      queryClient.invalidateQueries({ queryKey: queryKeys.users.myProfile })
      toast.success("Cover banner updated.")
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to upload banner."),
  })

  const deleteBannerMutation = useMutation({
    mutationFn: () => usersApi.deleteBanner(),
    onSuccess: async () => {
      // Backend deletes from Cloudinary without clearing DB user.banner.
      await refreshUser()
      queryClient.invalidateQueries({ queryKey: queryKeys.users.myProfile })
      toast.info(
        "Banner file removed from storage. Note: the current backend does not clear the saved banner URL in the database automatically."
      )
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to remove banner."),
  })

  const requestEmailMutation = useMutation({
    mutationFn: () => usersApi.changeEmailRequest(newEmail.trim().toLowerCase()),
    onSuccess: () => {
      setEmailStep("otp")
      toast.success("Verification code sent to your new email address.")
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Could not request email change."),
  })

  const confirmEmailMutation = useMutation({
    mutationFn: () => usersApi.changeEmailConfirm(emailOtp.trim()),
    onSuccess: (res) => {
      setUser(res.user)
      setEmailStep("idle")
      setNewEmail("")
      setEmailOtp("")
      toast.success("Email address updated.")
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Invalid OTP."),
  })

  const changePasswordMutation = useMutation({
    mutationFn: () =>
      usersApi.changePassword({ oldPassword, newPassword, confirmPassword }),
    onSuccess: () => {
      setOldPassword("")
      setNewPassword("")
      setConfirmPassword("")
      toast.success("Password changed successfully.")
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Could not change password."),
  })

  const savePhoneMutation = useMutation({
    mutationFn: () => usersApi.savePhone(phoneNumber.trim()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.phone })
      toast.success("Phone number saved.")
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Could not save phone number."),
  })

  const deletePhoneMutation = useMutation({
    mutationFn: () => usersApi.deletePhone(),
    onSuccess: () => {
      setPhoneNumber("")
      queryClient.invalidateQueries({ queryKey: queryKeys.users.phone })
      toast.success("Phone number removed.")
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Could not remove phone number."),
  })

  const handleImagePick = (
    e: ChangeEvent<HTMLInputElement>,
    cb: (file: File) => void
  ) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Please select an image smaller than 10 MB.")
      return
    }
    cb(file)
  }

  const handleProfileSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error("Name cannot be empty.")
      return
    }
    updateProfileMutation.mutate()
  }

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters.")
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match.")
      return
    }
    changePasswordMutation.mutate()
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-ink">
          Settings
        </h1>
        <p className="text-sm text-ink-muted">
          Manage your profile, photos, email address, phone number, and password.
        </p>
      </header>

      {/* Profile Photos */}
      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-5 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-2">
          <Camera className="h-4 w-4 text-forest" />
          <h2 className="text-base font-bold text-ink">Profile appearance</h2>
        </div>

        {/* Banner preview */}
        <div className="space-y-2.5">
          <div className="relative h-32 w-full overflow-hidden rounded-xl border border-border bg-gradient-to-br from-forest to-[#285A50]">
            {user?.banner && (
              <img src={user.banner} alt="Cover banner" className="h-full w-full object-cover" />
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              onChange={(e) => handleImagePick(e, (f) => uploadBannerMutation.mutate(f))}
              className="sr-only"
            />
            <Button
              size="sm"
              variant="outline"
              isLoading={uploadBannerMutation.isPending}
              onClick={() => bannerInputRef.current?.click()}
            >
              Upload banner
            </Button>
            {user?.banner && (
              <Button
                size="sm"
                variant="ghost"
                className="text-danger hover:bg-danger-soft"
                isLoading={deleteBannerMutation.isPending}
                onClick={() => deleteBannerMutation.mutate()}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove banner
              </Button>
            )}
          </div>
        </div>

        {/* Avatar */}
        <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-border">
          <Avatar src={user?.avatar} name={user?.name} size="lg" />
          <div className="flex flex-wrap gap-2">
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              onChange={(e) => handleImagePick(e, (f) => uploadAvatarMutation.mutate(f))}
              className="sr-only"
            />
            <Button
              size="sm"
              variant="outline"
              isLoading={uploadAvatarMutation.isPending}
              onClick={() => avatarInputRef.current?.click()}
            >
              Change photo
            </Button>
            {user?.avatar && (
              <Button
                size="sm"
                variant="ghost"
                className="text-danger hover:bg-danger-soft"
                isLoading={deleteAvatarMutation.isPending}
                onClick={() => deleteAvatarMutation.mutate()}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove photo
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Name & Bio */}
      <form
        onSubmit={handleProfileSubmit}
        className="rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-4 shadow-[var(--shadow-card)]"
      >
        <div className="flex items-center gap-2">
          <UserIcon className="h-4 w-4 text-forest" />
          <h2 className="text-base font-bold text-ink">Profile details</h2>
        </div>

        <Field label="Full name" htmlFor="settings-name" required>
          <Input
            id="settings-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
          />
        </Field>

        <Field
          label="Short bio"
          htmlFor="settings-bio"
          hint={`${bio.length} / 100 characters`}
        >
          <Textarea
            id="settings-bio"
            rows={2}
            maxLength={100}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Say hello to your neighbors…"
          />
        </Field>

        <div className="rounded-lg border border-border bg-ivory/70 p-3 flex items-start gap-2.5">
          <MapPin className="h-4 w-4 text-terracotta shrink-0 mt-0.5" />
          <div className="text-xs text-ink-muted leading-relaxed">
            <p className="font-semibold text-ink">
              {[user?.neighborhood, user?.city, user?.state].filter(Boolean).join(", ")}
            </p>
            <p className="mt-0.5">
              Neighborhood assignment is currently read-only because the backend API does not expose a location-change endpoint.
            </p>
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" size="sm" isLoading={updateProfileMutation.isPending}>
            Save details
          </Button>
        </div>
      </form>

      {/* Email Address */}
      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-4 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-forest" />
            <h2 className="text-base font-bold text-ink">Email address</h2>
          </div>
          {user?.isEmailVerified && (
            <Badge tone="success">
              <CheckCircle2 className="h-3 w-3" />
              Verified
            </Badge>
          )}
        </div>

        <p className="text-sm text-ink-muted">
          Current email: <strong className="text-ink">{user?.email}</strong>
        </p>

        {emailStep === "idle" ? (
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Enter new email address"
              aria-label="New email address"
            />
            <Button
              variant="outline"
              disabled={!newEmail.trim()}
              isLoading={requestEmailMutation.isPending}
              onClick={() => requestEmailMutation.mutate()}
              className="shrink-0"
            >
              Send OTP
            </Button>
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-border bg-ivory/60 p-4">
            <p className="text-xs text-ink-muted">
              Enter the 6-digit code sent to <strong>{newEmail}</strong>.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                inputMode="numeric"
                maxLength={6}
                value={emailOtp}
                onChange={(e) => setEmailOtp(e.target.value)}
                placeholder="6-digit OTP"
              />
              <Button
                disabled={emailOtp.trim().length !== 6}
                isLoading={confirmEmailMutation.isPending}
                onClick={() => confirmEmailMutation.mutate()}
                className="shrink-0"
              >
                Confirm email
              </Button>
              <Button variant="ghost" onClick={() => setEmailStep("idle")}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Phone Number */}
      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-4 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-2">
          <Phone className="h-4 w-4 text-forest" />
          <h2 className="text-base font-bold text-ink">Phone number</h2>
        </div>

        <p className="text-xs text-ink-muted">
          Optional 10-digit phone number associated with your private account record.
        </p>

        <div className="flex flex-col sm:flex-row gap-2">
          <Input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
            placeholder="10-digit mobile number"
            aria-label="Phone number"
          />
          <Button
            variant="outline"
            disabled={phoneNumber.length !== 10}
            isLoading={savePhoneMutation.isPending}
            onClick={() => savePhoneMutation.mutate()}
            className="shrink-0"
          >
            Save phone
          </Button>
          {phoneQuery.data?.phoneNumber && (
            <Button
              variant="ghost"
              className="text-danger hover:bg-danger-soft shrink-0"
              isLoading={deletePhoneMutation.isPending}
              onClick={() => deletePhoneMutation.mutate()}
            >
              Remove
            </Button>
          )}
        </div>
      </section>

      {/* Change Password */}
      <form
        onSubmit={handlePasswordSubmit}
        className="rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-4 shadow-[var(--shadow-card)]"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-forest" />
          <h2 className="text-base font-bold text-ink">Change password</h2>
        </div>

        <Field label="Current password" htmlFor="old-password" required>
          <Input
            id="old-password"
            type="password"
            autoComplete="current-password"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="New password" htmlFor="new-password" required>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 6 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </Field>
          <Field label="Confirm new password" htmlFor="confirm-new-password" required>
            <Input
              id="confirm-new-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </Field>
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            size="sm"
            disabled={!oldPassword || !newPassword || !confirmPassword}
            isLoading={changePasswordMutation.isPending}
          >
            Update password
          </Button>
        </div>
      </form>
    </div>
  )
}
