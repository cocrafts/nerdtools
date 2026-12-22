#include "self.h"
#include <libproc.h>
#include <mach/mach_time.h>
#include <unistd.h>
#include <termios.h>
#include <signal.h>
#include <stdlib.h>

/* out[0] = CPU time used so far in ns (user + system), out[1] = resident bytes now. */
int32_t clqSelf(double *out, int64_t room) {
	struct proc_taskinfo info;
	mach_timebase_info_data_t base;
	if (out == NULL || room < 2) return -1;
	if (proc_pidinfo(getpid(), PROC_PIDTASKINFO, 0, &info, (int)sizeof info) != (int)sizeof info) return -1;
	if (mach_timebase_info(&base) != KERN_SUCCESS || base.denom == 0) return -2;
	double units = (double)info.pti_total_user + (double)info.pti_total_system;
	out[0] = units * (double)base.numer / (double)base.denom;
	out[1] = (double)info.pti_resident_size;
	return 0;
}

static struct termios clqCooked;

static void clqRestore(void) { tcsetattr(STDIN_FILENO, TCSANOW, &clqCooked); }

static void clqRestoreAndDie(int sig) {
	clqRestore();
	signal(sig, SIG_DFL);
	raise(sig);
}

/* Keys arrive one at a time without echo; the terminal is restored on exit and on SIGINT/SIGTERM/SIGHUP. */
int32_t clqKeys(void) {
	struct termios raw;
	if (!isatty(STDIN_FILENO) || tcgetattr(STDIN_FILENO, &clqCooked) != 0) return -1;
	raw = clqCooked;
	raw.c_lflag &= ~(ICANON | ECHO);
	raw.c_cc[VMIN] = 1;
	raw.c_cc[VTIME] = 0;
	if (tcsetattr(STDIN_FILENO, TCSANOW, &raw) != 0) return -1;
	atexit(clqRestore);
	signal(SIGINT, clqRestoreAndDie);
	signal(SIGTERM, clqRestoreAndDie);
	signal(SIGHUP, clqRestoreAndDie);
	return 0;
}
