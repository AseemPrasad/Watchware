package com.watchware.demo;

import java.util.List;

public interface Worker {
    void runTask();
}

public class BaseWorker {
    protected void logStatus() {}
}

public class AppWorker extends BaseWorker implements Worker {
    public void runTask() {
        logStatus();
    }
}
