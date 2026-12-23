#!/bin/bash
# renders every final image in turn; each one also writes its depth map
cd "$(dirname "$0")"; O=${1:-../raw}; mkdir -p $O; P=/home/user/bvenv/bin/python; W=1600; H=900; S=36
run(){ n=$1; shift; [ -f $O/$n.png ] && return; $P "$@" > $O/$n.log 2>&1; echo "$n $?" >> $O/status.txt; }
run ext exterior.py $O/ext 2400 1350 48 1.2
run suite bedroom.py suite suite 1 $O/suite $W $H $S .75
run dining dining.py dining dining $O/dining $W $H $S 1.0
run pool pool.py 1 $O/pool $W $H $S 1.5
run bath bath.py $O/bath $W $H $S .7
run sea bedroom.py sea sea 1 $O/sea $W $H $S .75
run hall dining.py hall hall $O/hall $W $H $S .5
run garden bedroom.py garden garden 1 $O/garden $W $H $S .75
run table dining.py dining table $O/table $W $H $S .9
run detail bedroom.py suite detail 1 $O/detail $W $H $S .6
echo ALLDONE >> $O/status.txt
