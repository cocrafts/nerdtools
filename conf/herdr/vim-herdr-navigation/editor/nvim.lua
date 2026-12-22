-- vim-herdr-navigation — Neovim side
--
-- Seamless <C-h/j/k/l> navigation between Neovim splits and herdr or Haro panes:
-- move between Neovim splits, and at a split edge hand off to the terminal so
-- focus crosses into the neighbouring pane. Outside herdr and Haro it falls back
-- to tmux (if any) or plain wincmd, so a tmux setup keeps working.
--
-- Load it so it wins over other <C-h/j/k/l> mappings (e.g. vim-tmux-navigator).
-- The simplest reliable way is to drop it in your config's after/plugin dir:
--   cp editor/nvim.lua ~/.config/nvim/after/plugin/herdr_nav.lua
-- or source it from your config after plugins load:
--   dofile("/path/to/vim-herdr-navigation/editor/nvim.lua")

local function resolve_haro_server()
  local canonical = vim.fn.expand("~/.haro/bin/haro-server")
  if vim.fn.executable(canonical) == 1 then
    return canonical
  end
  local injected = vim.env.HARO_SERVER_BIN
  if injected and injected ~= "" and vim.fn.executable(injected) == 1 then
    return injected
  end
  if vim.fn.executable("haro-server") == 1 then
    return "haro-server"
  end
  local server_root = vim.fn.expand("~/.haro/server")
  local handle = vim.uv.fs_scandir(server_root)
  if handle then
    local candidates = {}
    while true do
      local name, ftype = vim.uv.fs_scandir_next(handle)
      if not name then
        break
      end
      if ftype == "directory" then
        local bin = server_root .. "/" .. name .. "/haro-server"
        if vim.fn.executable(bin) == 1 then
          local stat = vim.uv.fs_stat(server_root .. "/" .. name)
          if stat then
            candidates[#candidates + 1] = { path = bin, mtime = stat.mtime.sec }
          end
        end
      end
    end
    if #candidates > 0 then
      table.sort(candidates, function(a, b)
        return a.mtime > b.mtime
      end)
      return candidates[1].path
    end
  end
  return nil
end

local function nav(wincmd, dir)
  local prev = vim.api.nvim_get_current_win()
  vim.cmd("wincmd " .. wincmd)
  if vim.api.nvim_get_current_win() ~= prev then
    return -- moved within Neovim
  end
  -- At a split edge: cross into the surrounding multiplexer. Haro sets
  -- TERM_PROGRAM in its panes, so a Haro started from a herdr shell still wins
  -- over the HERDR_* variables it inherited.
  if vim.env.TERM_PROGRAM == "Haro" and vim.env.HARO_PANE_ID and vim.env.HARO_PANE_ID ~= "" then
    local haro = resolve_haro_server()
    if not haro then
      vim.notify(
        "haro-server not found; install Haro or set HARO_SERVER_BIN",
        vim.log.levels.WARN
      )
      return
    end
    vim.fn.system({ haro, "focus", dir, "--pane", vim.env.HARO_PANE_ID })
  elseif vim.env.HERDR_PANE_ID and vim.env.HERDR_PANE_ID ~= "" then
    local herdr = vim.env.HERDR_BIN_PATH
    if herdr == nil or herdr == "" then
      herdr = "herdr"
    end
    vim.fn.system({ herdr, "pane", "focus", "--direction", dir, "--current" })
  elseif vim.env.HC_TERMINAL_ID and vim.env.HC_TERMINAL_ID ~= "" then
    vim.fn.jobstart({ "hc", "label", vim.env.HC_TERMINAL_ID, ("herdr.nav=%s:%d"):format(dir, vim.uv.hrtime()) })
  elseif vim.env.TMUX and vim.env.TMUX ~= "" then
    local tmux = { left = "Left", down = "Down", up = "Up", right = "Right" }
    pcall(vim.cmd, "TmuxNavigate" .. tmux[dir])
  end
end

local mods = vim.g.herdr_nav_mods or { "C" }

local function map(key, dir, desc)
  for _, mod in ipairs(mods) do
    vim.keymap.set("n", "<" .. mod .. "-" .. key .. ">", function()
      nav(key, dir)
    end, { silent = true, noremap = true, desc = desc })
  end
end

map("h", "left", "Navigate left (vim/herdr)")
map("j", "down", "Navigate down (vim/herdr)")
map("k", "up", "Navigate up (vim/herdr)")
map("l", "right", "Navigate right (vim/herdr)")

-- Tell the herdr side that Neovim owns this pane's <C-h/j/k/l>. herdr detects
-- Vim from the pane's foreground process, which needs a tty process group and
-- so never works on Windows/ConPTY. A marker file works everywhere.
local function marker()
  local pane = vim.env.HERDR_PANE_ID
  if pane == nil or pane == "" then
    return nil
  end
  local sock = vim.env.HERDR_SOCKET_PATH
  local dir
  if sock ~= nil and sock ~= "" then
    dir = vim.fs.dirname(vim.fs.normalize(sock))
  else
    dir = vim.fn.expand("~/.config/herdr")
  end
  return vim.fs.joinpath(dir, "nav", "vim-" .. pane:gsub(":", "-"))
end

local path = marker()
if path then
  local function claim()
    vim.fn.mkdir(vim.fs.dirname(path), "p")
    local file = io.open(path, "w")
    if file then
      file:close()
    end
  end
  claim()
  -- Nested Neovim instances share the pane, so re-claim whenever we regain it.
  vim.api.nvim_create_autocmd({ "FocusGained", "VimResume" }, { callback = claim })
  vim.api.nvim_create_autocmd("VimLeave", {
    callback = function()
      os.remove(path)
    end,
  })
end
