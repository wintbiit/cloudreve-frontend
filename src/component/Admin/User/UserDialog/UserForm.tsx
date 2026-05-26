import { OpenInNew } from "@mui/icons-material";
import {
  Box,
  Collapse,
  Divider,
  FormControl,
  Grid2 as Grid,
  Link,
  ListItemText,
  SelectChangeEvent,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useSnackbar } from "notistack";
import { useCallback, useContext, useState } from "react";
import { useTranslation } from "react-i18next";
import { sendCalibrateUserStorage } from "../../../../api/api";
import { AdminUserGroup, GroupEnt, User, UserStatus } from "../../../../api/dashboard";
import { useAppDispatch } from "../../../../redux/hooks";
import { DefaultCloseAction } from "../../../Common/Snackbar/snackbar";
import { DenseFilledTextField, DenseSelect, SecondaryButton } from "../../../Common/StyledComponents";
import UserAvatar from "../../../Common/User/UserAvatar";
import { SquareMenuItem } from "../../../FileManager/ContextMenu/ContextMenu";
import Delete from "../../../Icons/Delete";
import SettingForm, { ProChip } from "../../../Pages/Setting/SettingForm";
import { CapacityBar } from "../../../Pages/Setting/StorageSetting";
import { GroupMultiSelectionInput } from "../../Common/GroupSelectionInput";
import ProDialog from "../../Common/ProDialog";
import { NoMarginHelperText } from "../../Settings/Settings";
import { UserDialogContext } from "./UserDialog";

const UserForm = ({ reload, setLoading }: { reload: () => void; setLoading: (loading: boolean) => void }) => {
  const dispatch = useAppDispatch();
  const { enqueueSnackbar } = useSnackbar();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const { t } = useTranslation("dashboard");
  const { formRef, values, setUser } = useContext(UserDialogContext);
  const [proOpen, setProOpen] = useState(false);
  const [availableGroups, setAvailableGroups] = useState<GroupEnt[]>([]);

  const removeAvatar = useCallback(() => {
    setUser((prev) => ({ ...prev, avatar: undefined }));
  }, [setUser]);

  const onEmailChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setUser((prev) => ({ ...prev, email: e.target.value }));
    },
    [setUser],
  );

  const onNickChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setUser((prev) => ({ ...prev, nick: e.target.value }));
    },
    [setUser],
  );

  const onStatusChange = useCallback(
    (e: SelectChangeEvent<unknown>) => {
      setUser((prev) => ({ ...prev, status: e.target.value as UserStatus }));
    },
    [setUser],
  );

  const onGroupChange = useCallback(
    (value: string[]) => {
      const groupIds = value.map((v) => parseInt(v)).filter((v) => !Number.isNaN(v));
      setUser((prev) => ({ ...prev, groups: syncGroups(prev.groups ?? [], availableGroups, groupIds) }));
    },
    [availableGroups, setUser],
  );

  const onPrimaryGroupChange = useCallback(
    (e: SelectChangeEvent<unknown>) => {
      const primaryGroupID = Number(e.target.value);
      setUser((prev) => ({
        ...prev,
        groups: (prev.groups ?? []).map((group) => ({
          ...group,
          is_primary: group.id === primaryGroupID,
          expires_at: group.id === primaryGroupID ? undefined : group.expires_at,
        })),
      }));
    },
    [setUser],
  );

  const onGroupExpiresChange = useCallback(
    (groupID: number, value: string) => {
      setUser((prev) => ({
        ...prev,
        groups: (prev.groups ?? []).map((group) =>
          group.id === groupID
            ? {
                ...group,
                expires_at: value ? new Date(value).toISOString() : undefined,
              }
            : group,
        ),
      }));
    },
    [setUser],
  );

  const onPasswordChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setUser((prev) => ({ ...prev, password: e.target.value ? e.target.value : undefined }));
    },
    [setUser],
  );

  const onReset2FA = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      setUser((prev) => ({ ...prev, two_fa_enabled: false }));
    },
    [setUser],
  );

  const onCalibrateStorage = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      setLoading(true);
      dispatch(sendCalibrateUserStorage(values.id))
        .then(() => {
          reload();
          enqueueSnackbar({
            message: t("user.calibrateStorageSuccess"),
            variant: "success",
            action: DefaultCloseAction,
          });
        })
        .finally(() => {
          setLoading(false);
        });
    },
    [dispatch, values.id],
  );

  const groups = values.groups ?? [];
  const selectedIDs = groups.map((group) => group.id);
  const primaryGroupID = groups.find((group) => group.is_primary)?.id;

  return (
    <Box component={"form"} ref={formRef} onSubmit={(e) => e.preventDefault()}>
      <ProDialog open={proOpen} onClose={() => setProOpen(false)} />
      <Stack spacing={isMobile ? 2 : 3} direction={isMobile ? "column" : "row"}>
        <Stack spacing={isMobile ? 2 : 3} direction={"column"} sx={{ minWidth: 200 }}>
          <SettingForm title={t("user.avatar")} noContainer lgWidth={12}>
            <UserAvatar
              square
              overwriteTextSize
              sx={{
                width: 150,
                height: 150,
              }}
              user={{
                created_at: values.created_at,
                nickname: values.nick ?? "",
                id: values.avatar ? values.hash_id ?? "" : "dummy",
              }}
            />
            <Collapse in={!!values.avatar} unmountOnExit>
              <SecondaryButton sx={{ mt: 1 }} onClick={removeAvatar} variant="contained" startIcon={<Delete />}>
                {t("user.removeAvatar")}
              </SecondaryButton>
            </Collapse>
          </SettingForm>
          <SettingForm title={t("user.id")} noContainer lgWidth={12}>
            <Typography variant="body2" color="text.secondary">
              {t("user.idValue", { id: values.id, hash_id: values.hash_id })}
            </Typography>
          </SettingForm>
          <SettingForm title={t("application:vas.quota")} noContainer lgWidth={12}>
            <Box sx={{ mt: 1, width: "100%" }}>
              <CapacityBar forceRow capacity={values.capacity} />
            </Box>
            <Typography variant="body2" sx={{ mt: 1 }}>
              <Link href="#/" onClick={onCalibrateStorage} underline="hover">
                {t("user.calibrateStorage")}
              </Link>
            </Typography>
          </SettingForm>
          <Box>
            <SecondaryButton
              sx={{ mt: 1 }}
              onClick={() => setProOpen(true)}
              variant="contained"
              startIcon={<OpenInNew />}
            >
              {t("user.openUserFiles")} <ProChip label="Pro" color="primary" size="small" />
            </SecondaryButton>
          </Box>
        </Stack>
        <Divider orientation="vertical" flexItem />
        <Box sx={{ flexGrow: 1 }}>
          <Grid container spacing={isMobile ? 2 : 3}>
            <SettingForm title={t("user.email")} noContainer lgWidth={6}>
              <DenseFilledTextField fullWidth type="email" value={values.email} required onChange={onEmailChange} />
            </SettingForm>
            <SettingForm title={t("user.nick")} noContainer lgWidth={6}>
              <DenseFilledTextField fullWidth value={values.nick} required onChange={onNickChange} />
            </SettingForm>
            <SettingForm title={t("user.userStatus")} noContainer lgWidth={6}>
              <FormControl fullWidth>
                <DenseSelect value={values.status} onChange={onStatusChange}>
                  {Object.values(UserStatus).map((value) => (
                    <SquareMenuItem value={value} key={value}>
                      <ListItemText slotProps={{ primary: { variant: "body2" } }}>
                        {t(`user.status_${value}`)}
                      </ListItemText>
                    </SquareMenuItem>
                  ))}
                </DenseSelect>
              </FormControl>
            </SettingForm>
            <SettingForm title={t("user.group")} noContainer lgWidth={12}>
              <GroupMultiSelectionInput
                value={selectedIDs.map((id) => id.toString())}
                onChange={onGroupChange}
                onGroupsLoaded={setAvailableGroups}
                fullWidth
                required
              />
            </SettingForm>
            <SettingForm title={t("user.primaryGroup")} noContainer lgWidth={6}>
              <FormControl fullWidth>
                <DenseSelect value={primaryGroupID?.toString() ?? ""} onChange={onPrimaryGroupChange} required>
                  {selectedIDs.map((groupID) => (
                    <SquareMenuItem value={groupID.toString()} key={groupID}>
                      <ListItemText slotProps={{ primary: { variant: "body2" } }}>
                        {groupName(groupID, groups, availableGroups)}
                      </ListItemText>
                    </SquareMenuItem>
                  ))}
                </DenseSelect>
              </FormControl>
            </SettingForm>
            <SettingForm title={t("user.groupExpired")} noContainer lgWidth={6}>
              <Stack spacing={1}>
                {groups.map((group) => (
                  <Stack direction={isMobile ? "column" : "row"} spacing={1} key={group.id}>
                    <Typography variant="body2" color="text.secondary" sx={{ minWidth: 120, pt: isMobile ? 0 : 1 }}>
                      {groupName(group.id, groups, availableGroups)}
                    </Typography>
                    <DenseFilledTextField
                      fullWidth
                      type="datetime-local"
                      value={group.is_primary ? "" : toDateTimeLocal(group.expires_at)}
                      onChange={(e) => onGroupExpiresChange(group.id, e.target.value)}
                      disabled={group.is_primary}
                    />
                  </Stack>
                ))}
              </Stack>
              <NoMarginHelperText>{t("user.groupExpiredDes")}</NoMarginHelperText>
            </SettingForm>
            <SettingForm title={t("application:vas.points")} noContainer lgWidth={6} pro>
              <DenseFilledTextField
                slotProps={{
                  htmlInput: {
                    type: "number",
                    min: 0,
                    readOnly: true,
                  },
                }}
                fullWidth
                value={0}
              />
            </SettingForm>
            <SettingForm title={t("user.password")} noContainer lgWidth={6}>
              <DenseFilledTextField
                placeholder={t("user.passwordDes")}
                fullWidth
                value={values.password ?? ""}
                slotProps={{
                  htmlInput: {
                    minLength: 6,
                  },
                }}
                onChange={onPasswordChange}
                type={"password"}
              />
            </SettingForm>
            <SettingForm title={t("user.createdAt")} noContainer lgWidth={6}>
              <DenseFilledTextField
                fullWidth
                value={values.created_at ?? ""}
                slotProps={{ htmlInput: { readOnly: true } }}
              />
            </SettingForm>
            <SettingForm title={t("user.2FA")} noContainer lgWidth={6}>
              <Typography variant="body2" color="text.secondary">
                {values.two_fa_enabled ? t("user.2FAEnabled") : t("user.notEnabled")}
                {values.two_fa_enabled && (
                  <Link href="#/" onClick={onReset2FA} sx={{ ml: 1 }} underline="hover">
                    {t("user.reset2Fa")}
                  </Link>
                )}
              </Typography>
            </SettingForm>
          </Grid>
        </Box>
      </Stack>
    </Box>
  );
};

const syncGroups = (current: AdminUserGroup[], available: GroupEnt[], groupIDs: number[]): AdminUserGroup[] => {
  const currentPrimaryID = current.find((group) => group.is_primary)?.id;
  const primaryID = currentPrimaryID && groupIDs.includes(currentPrimaryID) ? currentPrimaryID : groupIDs[0];
  return groupIDs.map((groupID) => {
    const existing = current.find((group) => group.id === groupID);
    const loaded = available.find((group) => group.id === groupID);
    return {
      ...loaded,
      ...existing,
      id: groupID,
      name: existing?.name ?? loaded?.name ?? `#${groupID}`,
      edges: existing?.edges ?? loaded?.edges ?? {},
      is_primary: groupID === primaryID,
      expires_at: groupID === primaryID ? undefined : existing?.expires_at,
    };
  });
};

const groupName = (groupID: number, selectedGroups: AdminUserGroup[], availableGroups: GroupEnt[]) => {
  const group =
    selectedGroups.find((candidate) => candidate.id === groupID) ??
    availableGroups.find((candidate) => candidate.id === groupID);
  return group?.name ?? `#${groupID}`;
};

const toDateTimeLocal = (value?: string) => {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

export default UserForm;
