from math import sqrt

class BaseHandler:
    def handle(self):
        pass

class DataProcessor(BaseHandler):
    def process(self, data):
        res = sqrt(16)
        self.handle()
        return res

def run_app():
    processor = DataProcessor()
    return processor.process([1, 2, 3])
