#!/usr/bin/env python3
"""Activate or roll back a published runtime release with current/previous pointers.

Activation admits the candidate Runtime as one graph. Knowledge selectors,
locale packages and teaching projection travel with that tree. Do not copy
or preserve the outgoing current knowledge locks onto the candidate.
"""

import argparse
import importlib.util
import json
import os
import subprocess
import sys
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
DEFAULT_SENTINELS = (
    "lessons/1-1/lesson.json",
    "lessons/1-1/interactive-manifest.json",
    "knowledge/authority-domain-shards/current.json",
    "knowledge/cards/authority/status.json",
    "knowledge/cards/authority/inventory.json",
)


def load_materializer():
    spec = importlib.util.spec_from_file_location("materialize_runtime", str(SCRIPT_DIR / "materialize-runtime.py"))
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


MATERIALIZE = load_materializer()
spec = importlib.util.spec_from_file_location('act_activation_storage', str(SCRIPT_DIR / 'storage-lifecycle.py'))
STORAGE = importlib.util.module_from_spec(spec)
spec.loader.exec_module(STORAGE)


class ActivateError(RuntimeError):
    def __init__(self, message, code=2):
        super(ActivateError, self).__init__(message)
        self.code = code


def pointers_path(state_dir):
    return state_dir / "pointers.json"


def read_pointers(state_dir):
    return MATERIALIZE.read_host_pointers(state_dir)


def write_pointers_atomic(state_dir, pointers):
    state_dir.mkdir(parents=True, exist_ok=True)
    payload = {"current": pointers["current"], "previous": pointers["previous"]}
    temporary = pointers_path(state_dir).with_name("pointers.json.tmp")
    temporary.write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    os.replace(str(temporary), str(pointers_path(state_dir)))


def is_production_view_root(state_dir):
    resolved = state_dir.as_posix().rstrip("/")
    return state_dir.name == "blob-views" or resolved.endswith("/data/runtime/blob-views")


def optional_command(*values):
    for value in values:
        if value:
            return value
    return None


def retarget_pointer(state_dir, name, view):
    link = state_dir / name
    if view is None:
        if link.exists() or link.is_symlink():
            link.unlink()
        return
    temporary = state_dir / ("%s.tmp" % name)
    if temporary.exists() or temporary.is_symlink():
        temporary.unlink()
    os.symlink(os.path.relpath(str(view), str(state_dir)), str(temporary))
    os.replace(str(temporary), str(link))


def commit_selection(state_dir, pointers, current_view):
    if current_view is None:
        retarget_pointer(state_dir, "previous", None)
        retarget_pointer(state_dir, "current", None)
        retarget_pointer(state_dir, "live", None)
        write_pointers_atomic(state_dir, pointers)
        return
    retarget_pointer(state_dir, "previous", MATERIALIZE.existing_view(state_dir, pointers.get("previous")))
    retarget_pointer(state_dir, "current", current_view)
    retarget_pointer(state_dir, "live", current_view)
    write_pointers_atomic(state_dir, pointers)


def restore_selection(state_dir, pointers):
    current_id = pointers.get("current")
    if not current_id:
        commit_selection(state_dir, {"current": None, "previous": None}, None)
        return
    current_view = MATERIALIZE.existing_view(state_dir, current_id)
    if current_view is None:
        raise ActivateError("unable to restore previous current view after consumer reload failure")
    commit_selection(state_dir, pointers, current_view)


ACTIVE_RECEIPT_NAME = "act-runtime-active-receipt.json"


def default_active_receipt_path(state_dir):
    if state_dir.name == "blob-views":
        return state_dir.parent / ACTIVE_RECEIPT_NAME
    return state_dir / ACTIVE_RECEIPT_NAME


def resolve_active_receipt_path(args, state_dir):
    override = optional_command(getattr(args, "active_receipt", None), os.environ.get("ACT_RUNTIME_ACTIVE_RECEIPT_PATH"))
    if override:
        return Path(override)
    return default_active_receipt_path(state_dir)


def snapshot_bytes(path):
    if path.is_file() and not path.is_symlink():
        return path.read_bytes()
    return None


def restore_bytes(path, payload):
    if payload is None:
        if path.is_symlink() or (path.exists() and path.is_file()):
            path.unlink()
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + ".tmp")
    temporary.write_bytes(payload)
    os.replace(str(temporary), str(path))


def receipt_generation(path):
    if not path.exists() and not path.is_symlink():
        return 0
    if path.is_dir() and not path.is_symlink():
        # Let write_active_receipt fail atomically with EISDIR and roll back cleanly.
        return 0
    if path.is_symlink() or not path.is_file():
        raise ActivateError("existing active receipt must be a regular file: %s" % path)
    try:
        document = json.loads(path.read_bytes().decode("utf-8"))
    except (OSError, ValueError):
        raise ActivateError("existing active receipt is unreadable or invalid JSON: %s" % path)
    if not isinstance(document, dict):
        raise ActivateError("existing active receipt must be a JSON object: %s" % path)
    selection = document.get("selection")
    if not isinstance(selection, dict):
        raise ActivateError("existing active receipt is missing selection object: %s" % path)
    generation = selection.get("generation")
    if isinstance(generation, int) and not isinstance(generation, bool) and generation >= 1:
        return generation
    raise ActivateError("existing active receipt has invalid generation: %s" % path)


def write_active_receipt(path, manifest, generation):
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "healthCheck": "readyz",
        "schemaVersion": "runtime-release-active-receipt.v1",
        "selection": {
            "generation": generation,
            "manifestSha256": manifest["manifestSha256"],
            "releaseId": manifest["releaseId"],
            "schemaVersion": "runtime-release-selection.v1",
            "treeSha256": manifest["treeSha256"],
        },
    }
    temporary = path.with_name(path.name + ".tmp")
    temporary.write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    os.replace(str(temporary), str(path))


def open_sentinels(view, manifest, requested):
    bindings = MATERIALIZE.file_bindings(manifest)
    names = requested or [path for path in DEFAULT_SENTINELS if path in bindings]
    if not names:
        raise ActivateError("no sentinels declared for this release")
    opened = []
    for relative in names:
        if relative not in bindings:
            raise ActivateError("sentinel is not in the candidate manifest: %s" % relative)
        path = view / relative
        try:
            with path.open("rb") as handle:
                if handle.read(1) == b"" and bindings[relative]["sizeBytes"] > 0:
                    raise ActivateError("sentinel is empty: %s" % relative)
        except OSError:
            raise ActivateError("sentinel is not readable: %s" % relative)
        opened.append(relative)
    return opened


def write_campus_evidence(path, payload_json, manifest, generation, smoke_passed=True):
    if generation is None or not isinstance(generation, int) or isinstance(generation, bool) or generation < 1:
        raise ActivateError("valid active receipt generation is required for campus evidence")
    try:
        evidence = json.loads(payload_json)
    except ValueError as error:
        raise ActivateError("invalid campus evidence payload: %s" % error)
    if not isinstance(evidence, dict):
        raise ActivateError("campus evidence payload must be a JSON object")
    evidence["releaseId"] = manifest["releaseId"]
    evidence["manifestSha256"] = manifest["manifestSha256"]
    evidence["treeSha256"] = manifest["treeSha256"]
    evidence["fileCount"] = manifest["fileCount"]
    evidence["totalBytes"] = manifest["totalBytes"]
    evidence["generation"] = generation
    evidence["smokePassed"] = bool(smoke_passed)
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name("." + path.name + ".tmp.%d" % os.getpid())
    temporary.write_text(json.dumps(evidence, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    os.chmod(str(temporary), 0o644)
    os.replace(str(temporary), str(path))
    return evidence


def run_shell(command, env, error):
    try:
        process = subprocess.run(
            command,
            shell=True,
            check=False,
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            close_fds=True,
        )
    except OSError as exc:
        raise ActivateError("%s: %s" % (error, exc))
    out_text = (process.stdout or b"").decode("utf-8", errors="replace")
    err_text = (process.stderr or b"").decode("utf-8", errors="replace")
    if out_text:
        sys.stderr.write(out_text)
    if err_text:
        sys.stderr.write(err_text)
    if process.returncode != 0:
        detail = (err_text or out_text or "").strip()
        if detail:
            if len(detail) > 600:
                detail = detail[-600:]
            raise ActivateError("%s: %s" % (error, detail))
        raise ActivateError(error)


def unmount_helper_checked(view):
    helper = view / MATERIALIZE.HELPER_NAME
    if not (helper.is_dir() and MATERIALIZE.is_exact_mountpoint(helper)):
        return None
    proc = subprocess.run(
        ["umount", str(helper)],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        close_fds=True,
        check=False,
    )
    if proc.returncode != 0:
        detail = (proc.stderr or b"").decode("utf-8", errors="replace").strip()
        return "failed to unmount candidate helper %s: %s" % (helper, detail or ("exit %d" % proc.returncode))
    if MATERIALIZE.is_exact_mountpoint(helper):
        return "candidate helper remains mounted after umount: %s" % helper
    return None


def run_smoke(command, view, required):
    if not command:
        if required:
            raise ActivateError("runtime smoke is required before selecting current")
        return
    env = os.environ.copy()
    candidate = str(view.resolve())
    env["RUNTIME_CONTENT_DIR"] = candidate
    env["ACT_RUNTIME_CANDIDATE_VIEW"] = candidate
    run_shell(command, env, "application runtime smoke failed")


def smoke_required(args, state_dir):
    return bool(args.require_smoke) or os.environ.get("ACT_RUNTIME_REQUIRE_SMOKE") == "1" or is_production_view_root(state_dir)


def resolve_blob_root(args):
    return optional_command(args.blob_root, os.environ.get("ACT_RUNTIME_BLOB_ROOT"))


def resolve_media_root(args, state_dir):
    configured = getattr(args, 'media_root', None) or os.environ.get('ACT_RUNTIME_PUBLIC_MEDIA_ROOT')
    if configured:
        return configured
    if is_production_view_root(state_dir):
        return str(state_dir.parent / 'ossfs' / 'public-media')
    return None


def default_bind_helper_command(state_dir, blob_root):
    if not (is_production_view_root(state_dir) and blob_root):
        return None
    return "bash %s" % (SCRIPT_DIR / "bind-runtime-blob-view-helper.sh")


def resolve_bind_helper(args, state_dir, blob_root):
    if getattr(args, "no_bind_helper", False):
        return None
    return optional_command(args.bind_helper, os.environ.get("ACT_RUNTIME_BIND_HELPER"), default_bind_helper_command(state_dir, blob_root))


def run_bind_helper(command, view, blob_root, media_root=None, media_directory=None):
    if not command:
        return
    env = os.environ.copy()
    candidate = str(view.resolve())
    env["ACT_RUNTIME_CANDIDATE_VIEW"] = candidate
    env["ACT_RUNTIME_BLOB_VIEW"] = candidate
    if blob_root:
        env["ACT_RUNTIME_BLOB_ROOT"] = blob_root
    if media_root:
        env['ACT_RUNTIME_PUBLIC_MEDIA_ROOT'] = media_root
    if media_directory:
        env['ACT_RUNTIME_PUBLIC_MEDIA_DIRECTORY'] = str(media_directory)
    run_shell(command, env, "candidate helper bind failed")


def uses_helper_leaves(view, bind_command):
    if bind_command:
        return True
    helper = view / MATERIALIZE.HELPER_NAME
    return helper.is_dir() and MATERIALIZE.is_exact_mountpoint(helper)


def resolve_media_locations(args, state_dir):
    if getattr(args, "no_media_catalog", False):
        return None, {}
    supplied = getattr(args, "media_directory", None)
    directory = MATERIALIZE.MEDIA_STORAGE.catalog_path(state_dir, supplied)
    catalog, canonical = MATERIALIZE.MEDIA_STORAGE.load_catalog(directory, required=bool(supplied))
    locations = MATERIALIZE.MEDIA_STORAGE.object_map(catalog) if canonical else {}
    return directory, locations


def make_view_selectable(args, store, state_dir, view, manifest, blob_root, protected_release_ids=None, already_verified_digests=False):
    bind = resolve_bind_helper(args, state_dir, blob_root)
    directory, locations = resolve_media_locations(args, state_dir)
    media_root = None if getattr(args, "no_media_catalog", False) else resolve_media_root(args, state_dir)
    use_helper = uses_helper_leaves(view, bind)
    helper = view / MATERIALIZE.HELPER_NAME
    helper_was_mounted = helper.is_dir() and MATERIALIZE.is_exact_mountpoint(helper)
    should_verify_digests = bool(getattr(args, "verify_digests", False)) and not already_verified_digests
    if getattr(args, "staging", False):
        MATERIALIZE.materialize_view_staging(
            store,
            manifest,
            view,
            blob_root=blob_root,
            use_helper_leaves=use_helper,
            media_locations=locations,
            media_root=media_root,
            verify_digests=should_verify_digests,
            protected_release_ids=protected_release_ids,
            state_root=state_dir,
        )
    else:
        if should_verify_digests:
            MATERIALIZE.verify_blob_digests(
                store,
                manifest,
                blob_root=blob_root,
                media_locations=locations,
                media_root=media_root,
            )
        if not MATERIALIZE.view_matches_manifest(view, manifest):
            MATERIALIZE.prepare_view(view, manifest)
    try:
        run_bind_helper(bind, view, blob_root, media_root, directory)
        use_helper = uses_helper_leaves(view, bind)
        if not getattr(args, "staging", False):
            MATERIALIZE.populate_view(
                store,
                manifest,
                view,
                blob_root=blob_root,
                use_helper_leaves=use_helper,
                media_locations=locations,
                media_root=media_root,
            )
        opened = open_sentinels(view, manifest, args.sentinel)
    except Exception as error:
        is_protected = manifest["releaseId"] in (protected_release_ids or set())
        if not helper_was_mounted and not is_protected:
            umount_err = unmount_helper_checked(view)
            if umount_err:
                raise ActivateError("%s (%s)" % (error, umount_err))
        raise
    return opened, (not helper_was_mounted and (helper.is_dir() and MATERIALIZE.is_exact_mountpoint(helper)))


def load_release_manifest(store, state_dir, release_id, manifest_override):
    if manifest_override:
        return MATERIALIZE.load_manifest(Path(manifest_override))
    view = MATERIALIZE.existing_view(state_dir, release_id)
    if view is not None:
        marker = view / MATERIALIZE.MATERIALIZED_MANIFEST
        if marker.is_file():
            return MATERIALIZE.load_manifest(marker)
    return MATERIALIZE.load_manifest(MATERIALIZE.manifest_path(store, release_id))


def cleanup_candidate_mount(view, release_id, newly_mounted, restored_pointers):
    restored = set(value for value in (restored_pointers.get("current"), restored_pointers.get("previous")) if value)
    if newly_mounted and release_id not in restored:
        return unmount_helper_checked(view)
    return None


def activate(args):
    store = Path(args.store_dir)
    state_dir = Path(args.state_dir)
    if state_dir.is_symlink():
        raise ActivateError("state-dir must not be a symlink: %s" % state_dir)
    blob_root = resolve_blob_root(args)
    pointers = read_pointers(state_dir)
    protected = set(value for value in (pointers.get("current"), pointers.get("previous")) if value)
    candidate = load_release_manifest(store, state_dir, args.release_id, args.manifest)
    if candidate["releaseId"] != args.release_id:
        raise ActivateError("candidate manifest releaseId does not match --release-id")
    current_manifest = None
    if pointers["current"]:
        current_manifest = load_release_manifest(store, state_dir, pointers["current"], None)
    delta = MATERIALIZE.changed_paths(current_manifest, candidate)
    _directory, locations = resolve_media_locations(args, state_dir)
    media_root = None if getattr(args, "no_media_catalog", False) else resolve_media_root(args, state_dir)
    MATERIALIZE.assert_blobs_visible(store, candidate, delta, blob_root=blob_root, media_locations=locations, media_root=media_root)
    already_verified_digests = False
    if getattr(args, "verify_digests", False):
        MATERIALIZE.verify_blob_digests(store, candidate, blob_root=blob_root, media_locations=locations, media_root=media_root)
        already_verified_digests = True
    view = state_dir / "views" / candidate["releaseId"]
    opened, newly_mounted = make_view_selectable(
        args,
        store,
        state_dir,
        view,
        candidate,
        blob_root,
        protected_release_ids=protected,
        already_verified_digests=already_verified_digests,
    )
    smoke = optional_command(args.smoke, os.environ.get("ACT_RUNTIME_SMOKE"))
    try:
        run_smoke(smoke, view, smoke_required(args, state_dir))
    except Exception as error:
        umount_err = cleanup_candidate_mount(view, candidate["releaseId"], newly_mounted, pointers)
        if umount_err:
            raise ActivateError("%s (%s)" % (error, umount_err))
        raise
    # Re-activating the already-current release must preserve previous so rollback remains available.
    if pointers["current"] == candidate["releaseId"]:
        next_pointers = {"current": candidate["releaseId"], "previous": pointers["previous"]}
    else:
        next_pointers = {"current": candidate["releaseId"], "previous": pointers["current"]}
    outgoing = pointers.get('previous')
    receipt_path = resolve_active_receipt_path(args, state_dir)
    previous_receipt = snapshot_bytes(receipt_path)
    campus_evidence_path = Path(args.campus_evidence_path) if getattr(args, "campus_evidence_path", None) else None
    previous_evidence = snapshot_bytes(campus_evidence_path) if campus_evidence_path is not None else None
    next_generation = receipt_generation(receipt_path) + 1
    reload = optional_command(args.reload_consumers, os.environ.get("ACT_RUNTIME_RELOAD_CONSUMERS"))
    rollback_reload = optional_command(getattr(args, "rollback_reload_consumers", None), os.environ.get("ACT_RUNTIME_ROLLBACK_RELOAD_CONSUMERS"))
    selection_touched = False
    receipt_touched = False
    evidence_touched = False
    reload_started = False
    campus_evidence = None
    try:
        if outgoing and outgoing not in next_pointers.values():
            STORAGE.retain(state_dir, load_release_manifest(store, state_dir, outgoing, None),
                           STORAGE.SIGNED_MEDIA_SECONDS, 'signed-media')
        selection_touched = True
        commit_selection(state_dir, next_pointers, view)
        receipt_touched = True
        try:
            write_active_receipt(receipt_path, candidate, next_generation)
        except Exception as receipt_error:
            raise ActivateError("unable to write active receipt after current pointer commit: %s" % receipt_error)
        if reload:
            reload_started = True
            run_shell(reload, None, "consumer reload failed after current pointer commit")
        if campus_evidence_path is not None:
            if not getattr(args, "campus_evidence_json", None):
                raise ActivateError("--campus-evidence-json is required when --campus-evidence-path is set")
            evidence_touched = True
            campus_evidence = write_campus_evidence(campus_evidence_path, args.campus_evidence_json, candidate, next_generation)
    except Exception as error:
        details = [str(error)]
        if selection_touched:
            try:
                restore_selection(state_dir, pointers)
            except Exception as restore_error:
                details.append("restore selection failed: %s" % restore_error)
        if receipt_touched:
            try:
                restore_bytes(receipt_path, previous_receipt)
            except Exception as restore_error:
                details.append("restore receipt failed: %s" % restore_error)
        if evidence_touched and campus_evidence_path is not None:
            try:
                restore_bytes(campus_evidence_path, previous_evidence)
            except Exception as restore_error:
                details.append("restore campus evidence failed: %s" % restore_error)
        if reload_started:
            recovery_cmd = reload if pointers.get("current") else rollback_reload
            if recovery_cmd:
                try:
                    run_shell(recovery_cmd, None, "consumer rollback reload failed")
                except Exception as rollback_reload_error:
                    details.append("consumer rollback reload failed: %s" % rollback_reload_error)
        umount_err = cleanup_candidate_mount(view, candidate["releaseId"], newly_mounted, pointers)
        if umount_err:
            details.append(umount_err)
        raise ActivateError("; ".join(details))
    result = {
        "action": "activate",
        "current": next_pointers["current"],
        "previous": next_pointers["previous"],
        "generation": next_generation,
        "deltaCount": len(delta),
        "sentinels": opened,
        "viewPath": str(view.resolve()),
    }
    if campus_evidence is not None:
        result["campusEvidence"] = campus_evidence
    return result


def rollback(args):
    state_dir = Path(args.state_dir)
    if state_dir.is_symlink():
        raise ActivateError("state-dir must not be a symlink: %s" % state_dir)
    pointers = read_pointers(state_dir)
    if not pointers["previous"]:
        raise ActivateError("no previous release to restore")
    previous_view = MATERIALIZE.existing_view(state_dir, pointers["previous"])
    if previous_view is None:
        raise ActivateError("previous view is not materialized; rollback will not rebuild it")
    next_pointers = {"current": pointers["previous"], "previous": pointers["current"]}
    store = Path(args.store_dir)
    previous_manifest = load_release_manifest(store, state_dir, pointers["previous"], None)
    blob_root = resolve_blob_root(args)
    protected = set(value for value in (pointers.get("current"), pointers.get("previous")) if value)
    make_view_selectable(args, store, state_dir, previous_view, previous_manifest, blob_root, protected_release_ids=protected)
    smoke = optional_command(args.smoke, os.environ.get("ACT_RUNTIME_SMOKE"))
    smoke_passed = False
    if smoke:
        run_smoke(smoke, previous_view, True)
        smoke_passed = True
    receipt_path = resolve_active_receipt_path(args, state_dir)
    previous_receipt = snapshot_bytes(receipt_path)
    default_evidence_path = receipt_path.parent / "campus-runtime-active-receipt.json"
    if getattr(args, "campus_evidence_path", None):
        campus_evidence_path = Path(args.campus_evidence_path)
    elif default_evidence_path.is_file() and not default_evidence_path.is_symlink():
        campus_evidence_path = default_evidence_path
    else:
        campus_evidence_path = None
    previous_evidence = snapshot_bytes(campus_evidence_path) if campus_evidence_path is not None else None
    next_generation = receipt_generation(receipt_path) + 1
    reload = optional_command(args.reload_consumers, os.environ.get("ACT_RUNTIME_RELOAD_CONSUMERS"))
    selection_touched = False
    receipt_touched = False
    evidence_touched = False
    reload_started = False
    campus_evidence = None
    try:
        selection_touched = True
        commit_selection(state_dir, next_pointers, previous_view)
        receipt_touched = True
        write_active_receipt(receipt_path, previous_manifest, next_generation)
        if reload:
            reload_started = True
            run_shell(reload, None, "consumer reload failed after current pointer commit")
        if campus_evidence_path is not None:
            evidence_touched = True
            evidence_obj = {
                "schemaVersion": "campus-runtime-activation-evidence.v1",
                "target": "campus",
                "action": "rollback",
                "rolledBackFrom": pointers["current"],
                "activeReceiptPath": str(receipt_path),
                "consumersReloaded": bool(reload),
            }
            if previous_evidence:
                try:
                    existing_ev = json.loads(previous_evidence.decode("utf-8"))
                    if isinstance(existing_ev, dict):
                        for key in ("schemaVersion", "target", "activeReceiptPath"):
                            if key in existing_ev:
                                evidence_obj[key] = existing_ev[key]
                except ValueError:
                    pass
            campus_evidence = write_campus_evidence(
                campus_evidence_path,
                json.dumps(evidence_obj, sort_keys=True),
                previous_manifest,
                next_generation,
                smoke_passed=smoke_passed,
            )
    except Exception as error:
        details = [str(error)]
        current_view = MATERIALIZE.existing_view(state_dir, pointers["current"])
        if selection_touched and current_view is not None:
            try:
                commit_selection(state_dir, pointers, current_view)
            except Exception as restore_error:
                details.append("restore selection failed: %s" % restore_error)
        if receipt_touched:
            try:
                restore_bytes(receipt_path, previous_receipt)
            except Exception as restore_error:
                details.append("restore receipt failed: %s" % restore_error)
        if evidence_touched and campus_evidence_path is not None:
            try:
                restore_bytes(campus_evidence_path, previous_evidence)
            except Exception as restore_error:
                details.append("restore campus evidence failed: %s" % restore_error)
        if reload_started:
            try:
                run_shell(reload, None, "consumer rollback reload failed")
            except Exception as rollback_reload_error:
                details.append("consumer rollback reload failed: %s" % rollback_reload_error)
        raise ActivateError("; ".join(details))
    result = {
        "action": "rollback",
        "current": next_pointers["current"],
        "previous": next_pointers["previous"],
        "generation": next_generation,
        "deltaCount": 0,
        "sentinels": [],
        "viewPath": str(previous_view.resolve()),
    }
    if campus_evidence is not None:
        result["campusEvidence"] = campus_evidence
    return result


def build_parser():
    parser = argparse.ArgumentParser(description="Switch current/previous runtime pointers.")
    parser.add_argument("--store-dir", required=True)
    parser.add_argument("--state-dir", required=True)
    parser.add_argument("--release-id")
    parser.add_argument("--manifest")
    parser.add_argument("--blob-root")
    parser.add_argument("--media-directory")
    parser.add_argument("--media-root")
    parser.add_argument("--rollback", action="store_true")
    parser.add_argument("--sentinel", action="append", default=[])
    parser.add_argument("--smoke")
    parser.add_argument("--require-smoke", action="store_true")
    parser.add_argument("--reload-consumers")
    parser.add_argument("--rollback-reload-consumers")
    parser.add_argument("--bind-helper")
    parser.add_argument("--no-bind-helper", action="store_true")
    parser.add_argument("--active-receipt")
    parser.add_argument("--verify-digests", action="store_true")
    parser.add_argument("--staging", action="store_true")
    parser.add_argument("--no-media-catalog", action="store_true")
    parser.add_argument("--campus-evidence-path")
    parser.add_argument("--campus-evidence-json")
    return parser


def main(argv=None):
    args = build_parser().parse_args(argv)
    try:
        with MATERIALIZE.selection_lock(Path(args.state_dir)):
            if args.rollback:
                if args.release_id:
                    raise ActivateError("--rollback cannot be combined with --release-id")
                result = rollback(args)
            else:
                if not args.release_id:
                    raise ActivateError("--release-id is required unless --rollback is set")
                result = activate(args)
    except (ActivateError, MATERIALIZE.MaterializeError, MATERIALIZE.MEDIA_STORAGE.MediaStorageError) as error:
        sys.stderr.write("%s\n" % error)
        return getattr(error, "code", 2)
    sys.stdout.write(json.dumps(result, indent=2, sort_keys=True) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
