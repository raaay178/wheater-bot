# kill -9 $(ps aux | grep 'wheater-bot' | awk '{print $2}')
ps aux  |  grep 'wheater-bot'  |  awk '{print $2}'  |  xargs kill -9