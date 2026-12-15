"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { FormAlert } from "@/components/ui/Form";
import { useToast } from "@/components/ui/Toast";
import {
  updateMyProfileAction,
  changeMyPasswordAction,
} from "@/server/actions/userActions";
import { signInWithEmailAndPassword } from "@/hooks/useFirebaseAuth";

interface ProfileEditFormsProps {
  email: string;
  initialName: string;
  initialUsername: string;
  initialPhone: string;
}

function toFieldErrors(
  fieldErrors: Record<string, string[] | undefined>,
): Record<string, string> {
  const errs: Record<string, string> = {};
  for (const [k, v] of Object.entries(fieldErrors)) {
    if (Array.isArray(v) && v[0]) errs[k] = v[0];
  }
  return errs;
}

export function ProfileEditForms({
  email,
  initialName,
  initialUsername,
  initialPhone,
}: ProfileEditFormsProps) {
  const { toast } = useToast();
  const router = useRouter();

  // ---- Profile (name + username + phone) ----
  const [name, setName] = React.useState(initialName);
  const [username, setUsername] = React.useState(initialUsername);
  const [phone, setPhone] = React.useState(initialPhone);
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [profileErrors, setProfileErrors] = React.useState<Record<string, string>>({});
  const [profileBanner, setProfileBanner] = React.useState<string | null>(null);

  async function onSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileErrors({});
    setProfileBanner(null);
    try {
      const res = await updateMyProfileAction({ name, username, phone });
      if (!res.ok) {
        if ("fieldErrors" in res) setProfileErrors(toFieldErrors(res.fieldErrors));
        else setProfileBanner(res.error);
        return;
      }
      setName(res.name);
      setUsername(res.username);
      setPhone(res.phone);
      // Refresh so the profile header reflects the new name immediately.
      router.refresh();
      toast({
        variant: "success",
        title: "Profile updated",
        description: "Your details have been saved.",
      });
    } catch (err) {
      setProfileBanner(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSavingProfile(false);
    }
  }

  // ---- Password ----
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [savingPassword, setSavingPassword] = React.useState(false);
  const [passwordErrors, setPasswordErrors] = React.useState<Record<string, string>>({});
  const [passwordBanner, setPasswordBanner] = React.useState<string | null>(null);

  async function onChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordErrors({});
    setPasswordBanner(null);

    if (!currentPassword) {
      setPasswordErrors({ currentPassword: "Enter your current password" });
      return;
    }

    setSavingPassword(true);
    try {
      // Verify the current password before applying the change.
      try {
        await signInWithEmailAndPassword(email, currentPassword);
      } catch {
        setPasswordErrors({ currentPassword: "Current password is incorrect" });
        return;
      }

      const res = await changeMyPasswordAction({ newPassword, confirmPassword });
      if (!res.ok) {
        if ("fieldErrors" in res) setPasswordErrors(toFieldErrors(res.fieldErrors));
        else setPasswordBanner(res.error);
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast({
        variant: "success",
        title: "Password updated",
        description: "Use your new password next time you sign in.",
      });
    } catch (err) {
      setPasswordBanner(err instanceof Error ? err.message : "Failed to update password");
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader>
          <CardTitle>Edit profile</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSaveProfile} className="flex flex-col gap-4">
            {profileBanner ? <FormAlert variant="error">{profileBanner}</FormAlert> : null}
            <Input
              label="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              placeholder="e.g. Jane Doe"
              error={profileErrors.name}
            />
            <Input
              label="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              error={profileErrors.username}
              hint="Used to sign in. Letters, numbers and underscores only."
            />
            <Input
              label="Phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="tel"
              autoComplete="tel"
              placeholder="+2348012345678"
              error={profileErrors.phone}
            />
            <div className="flex justify-end">
              <Button type="submit" loading={savingProfile}>
                Save changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Change password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onChangePassword} className="flex flex-col gap-4">
            {passwordBanner ? <FormAlert variant="error">{passwordBanner}</FormAlert> : null}
            <PasswordInput
              label="Current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              error={passwordErrors.currentPassword}
            />
            <PasswordInput
              label="New password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              hint="At least 8 characters, with one uppercase letter and one number."
              error={passwordErrors.newPassword}
            />
            <PasswordInput
              label="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              error={passwordErrors.confirmPassword}
            />
            <div className="flex justify-end">
              <Button type="submit" loading={savingPassword}>
                Update password
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
