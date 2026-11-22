" vim-herdr-navigation — Vim side
"
" Maps <C-h/j/k/l> to move between Vim splits. When there is no split in the
" requested direction (Vim is at an edge), hand off to herdr so focus crosses
" into the neighbouring herdr pane.
"
" Load it from your vimrc, e.g.:
"   source /path/to/vim-herdr-navigation/editor/vim.vim
"
" Only active inside a herdr or Haro pane (guards on $HERDR_PANE_ID, $HARO_PANE_ID).

let s:in_haro = $TERM_PROGRAM ==# 'Haro' && !empty($HARO_PANE_ID)
if empty($HERDR_PANE_ID) && !s:in_haro
  finish
endif

function! s:HerdrFocus(dir) abort
  if s:in_haro
    let l:haro = empty($HARO_SERVER_BIN) ? 'haro-server' : $HARO_SERVER_BIN
    call system(shellescape(l:haro) . ' focus ' . a:dir . ' --pane ' . $HARO_PANE_ID)
  else
    let l:herdr = empty($HERDR_BIN_PATH) ? 'herdr' : $HERDR_BIN_PATH
    call system(shellescape(l:herdr) . ' pane focus --direction ' . a:dir . ' --current')
  endif
endfunction

function! s:Navigate(wincmd, dir) abort
  let l:prev = winnr()
  execute 'wincmd ' . a:wincmd
  if winnr() == l:prev
    " No Vim window that way: cross into the herdr pane.
    call s:HerdrFocus(a:dir)
  endif
endfunction

nnoremap <silent> <C-h> :call <SID>Navigate('h', 'left')<CR>
nnoremap <silent> <C-j> :call <SID>Navigate('j', 'down')<CR>
nnoremap <silent> <C-k> :call <SID>Navigate('k', 'up')<CR>
nnoremap <silent> <C-l> :call <SID>Navigate('l', 'right')<CR>
