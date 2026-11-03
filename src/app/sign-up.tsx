import { logger } from "@/lib/logger";
import { useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import {
  NAME_MAX,
  PASSWORD_MIN,
  validateEmail,
  validateName,
  validateNewPassword,
} from "@/lib/authValidation";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ActivityIndicator,
  View,
  TextInput,
  Text,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  ScrollView,
} from "react-native";
import { toast } from "sonner-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { isGoogleSignInAvailable } from "@/lib/google-signin";
type FieldErrors = { name: string | null; email: string | null; password: string | null };
const NO_ERRORS: FieldErrors = { name: null, email: null, password: null };

export default function SignUp() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>(NO_ERRORS);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const router = useRouter();

  const clearError = (field: keyof FieldErrors) => {
    if (errors[field]) setErrors((e) => ({ ...e, [field]: null }));
  };

  const handleSignup = async () => {
    if (loading) return;
    // Check the form first; nothing is sent until it's valid
    const next: FieldErrors = {
      name: validateName(name),
      email: validateEmail(email),
      password: validateNewPassword(password),
    };
    setErrors(next);
    if (next.name || next.email || next.password) return;

    setLoading(true);
    try {
      // Never log the result: it holds the new user and their session
      const { error } = await authClient.signUp.email({
        email: email.trim(),
        password,
        name: name.trim(),
      });
      if (error) {
        logger.warn("Sign-up failed:", error.status, error.message);
        toast.error("Couldn't create your account", {
          description: error.message ?? "Please try again.",
        });
        return;
      }
      // Sign-up also signs the user in (better-auth autoSignIn), so don't navigate:
      // the session updates and Stack.Protected opens the tabs, as after sign-in.
      // (Going to /sign-in here would hit a screen guarded for signed-out users.)
      toast.success("Welcome to Shinro!", {
        description: "Your account is ready.",
      });
    } catch (err) {
      logger.error("Sign-up request failed:", err);
      toast.error("Couldn't reach the server", {
        description: "Check your connection and try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Lift the form above the keyboard; scrolling reaches fields on small screens */}
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoBox}>
            <Feather name="check-square" size={26} color="#FFFFFF" />
          </View>
          <Text style={styles.title}>Shinro</Text>
          <Text style={styles.subtitle}>
            Master your syllabus, step by step
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          {/* Name */}
          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <View style={styles.labelWithIcon}>
                <Feather name="user" size={14} color="#374151" />
                <Text style={styles.labelText}>Name</Text>
              </View>
            </View>
            <TextInput
              placeholder="e.g. Alex Chen"
              placeholderTextColor="#9CA3AF"
              value={name}
              onChangeText={(text) => {
                setName(text);
                clearError("name");
              }}
              style={[styles.input, errors.name && styles.inputError]}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              maxLength={NAME_MAX + 20}
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
              editable={!loading}
              accessibilityLabel="Name"
            />
            {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
          </View>

          {/* Email */}
          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <View style={styles.labelWithIcon}>
                <Feather name="mail" size={14} color="#374151" />
                <Text style={styles.labelText}>Email</Text>
              </View>
            </View>
            <TextInput
              ref={emailRef}
              placeholder="e.g. alex.chen@university.edu"
              placeholderTextColor="#9CA3AF"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                clearError("email");
              }}
              style={[styles.input, errors.email && styles.inputError]}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              editable={!loading}
              accessibilityLabel="Email"
            />
            {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}
          </View>

          {/* Password */}
          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <View style={styles.labelWithIcon}>
                <Feather name="lock" size={14} color="#374151" />
                <Text style={styles.labelText}>Password</Text>
              </View>
            </View>
            <View style={styles.inputWrapper}>
              <TextInput
                ref={passwordRef}
                placeholder="••••••••••••"
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  clearError("password");
                }}
                secureTextEntry={!showPassword}
                style={[styles.input, styles.inputWithIcon, errors.password && styles.inputError]}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="go"
                onSubmitEditing={handleSignup}
                editable={!loading}
                accessibilityLabel="Password"
              />
              <TouchableOpacity
                style={styles.eyeIcon}
                onPress={() => setShowPassword((v) => !v)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? "Hide password" : "Show password"}
              >
                <Feather
                  name={showPassword ? "eye-off" : "eye"}
                  size={18}
                  color="#9CA3AF"
                />
              </TouchableOpacity>
            </View>
            {errors.password ? (
              <Text style={styles.errorText}>{errors.password}</Text>
            ) : (
              <Text style={styles.hintText}>At least {PASSWORD_MIN} characters</Text>
            )}
          </View>

          {/* Sign up button */}
          <TouchableOpacity
            style={[styles.signInButton, loading && styles.buttonBusy]}
            onPress={handleSignup}
            disabled={loading}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityState={{ busy: loading, disabled: loading }}
          >
            {loading ? (
              <>
                <ActivityIndicator color="#FFFFFF" />
                <Text style={styles.signInButtonText}>Creating account…</Text>
              </>
            ) : (
              <>
                <Text style={styles.signInButtonText}>Sign up</Text>
                <Feather name="arrow-right" size={18} color="#FFFFFF" />
              </>
            )}
          </TouchableOpacity>

          {/* Google sign-in (not in Expo Go, which lacks its native module) */}
          {isGoogleSignInAvailable && (
            <>
              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>OR CONTINUE WITH</Text>
                <View style={styles.dividerLine} />
              </View>

              <View style={styles.socialRow}>
                <GoogleSignInButton />
              </View>
            </>
          )}

          {/* Sign up */}
          <View style={styles.signUpRow}>
            <Text style={styles.signUpText}>Already have an account?</Text>
            <TouchableOpacity onPress={() => router.replace("/sign-in")}>
              <Text style={styles.signUpLink}>Sign in</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  flex: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 24,
    justifyContent: "center",
  },

  // Header
  header: {
    alignItems: "center",
    marginBottom: 28,
  },
  logoBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "#16A673",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: "#6B7280",
  },

  // Form
  form: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  labelWithIcon: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  labelText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#374151",
  },
  forgotText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#16A673",
  },
  input: {
    height: 50,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 16,
    fontSize: 15,
    color: "#111827",
  },
  inputWithIcon: {
    paddingRight: 46,
  },
  inputError: {
    borderWidth: 1.5,
    borderColor: "#D64545",
    backgroundColor: "#FEF2F2",
  },
  errorText: {
    marginTop: 6,
    fontSize: 12,
    color: "#C53030",
  },
  hintText: {
    marginTop: 6,
    fontSize: 12,
    color: "#6B7280",
  },
  buttonBusy: {
    opacity: 0.8,
  },
  inputWrapper: {
    position: "relative",
    justifyContent: "center",
  },
  eyeIcon: {
    position: "absolute",
    right: 14,
  },

  // Checkbox row
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: "#D1D5DB",
    marginRight: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    backgroundColor: "#16A673",
    borderColor: "#16A673",
  },
  checkboxLabel: {
    fontSize: 13,
    color: "#6B7280",
  },

  // Sign in button
  signInButton: {
    height: 52,
    borderRadius: 26,
    backgroundColor: "#16A673",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 24,
  },
  signInButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },

  // Divider
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#E5E7EB",
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 11,
    fontWeight: "600",
    color: "#9CA3AF",
    letterSpacing: 0.5,
  },

  // SSO button
  ssoButton: {
    height: 50,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 12,
    gap: 10,
  },
  ssoButtonText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },

  // Social row
  socialRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  socialButton: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
  },
  socialButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },

  // Footer
  signUpRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 14,
  },
  signUpText: {
    fontSize: 13,
    color: "#6B7280",
  },
  signUpLink: {
    fontSize: 13,
    fontWeight: "600",
    color: "#16A673",
  },
});
